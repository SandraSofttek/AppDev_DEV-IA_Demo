import { NextResponse } from 'next/server';
import { z } from 'zod';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// Validation schema for updating a ticket
const updateTicketSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().min(1).optional(),
  category: z.enum(['hardware', 'software', 'red', 'otro']).optional(),
  priority: z.enum(['baja', 'media', 'alta', 'critica']).optional(),
  status: z.enum(['nuevo', 'en_proceso', 'en_espera', 'resuelto', 'reabierto', 'cerrado']).optional(),
  assignedToId: z.string().optional(),
});

// GET /api/tickets/[id] - Get ticket details
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const accessToken = request.cookies.get('access_token')?.value;
    if (!accessToken) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    const user = await verifyToken(accessToken);
    if (!user) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    // Get ticket
    const ticket = await pb.collection('tickets').getOne(id, {
      expand: 'department,client,assignedTo',
    });

    // Check access
    if (user.role === 'cliente' && ticket.client !== user.id) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    // Get comments for this ticket
    const comments = await pb.collection('comments').getList(1, 100, {
      filter: `ticket="${id}"`,
      sort: '-created',
      expand: 'author',
    });

    // Get history for this ticket
    const history = await pb.collection('ticket_history').getList(1, 100, {
      filter: `ticket="${id}"`,
      sort: 'created',
      expand: 'user',
    });

    return NextResponse.json({
      ...ticket,
      comments: comments.items,
      history: history.items,
    }, { status: 200 });
  } catch (error) {
    console.error('Get ticket error:', error);
    return NextResponse.json({ error: 'Ticket no encontrado' }, { status: 404 });
  }
}

// PATCH /api/tickets/[id] - Update a ticket
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const accessToken = request.cookies.get('access_token')?.value;
    if (!accessToken) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    const user = await verifyToken(accessToken);
    if (!user) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    // Get ticket
    const ticket = await pb.collection('tickets').getOne(id);

    // Check access - client can only update their own tickets in "nuevo" status
    if (user.role === 'cliente') {
      if (ticket.client !== user.id) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
      }
      if (ticket.status !== 'nuevo') {
        return NextResponse.json({ error: 'No se puede editar un ticket que no está en estado nuevo' }, { status: 403 });
      }
    }

    const body = await request.json();

    // Validate input
    const validation = updateTicketSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: validation.error.issues },
        { status: 400 }
      );
    }

    // Track changes for history
    const updates = validation.data;
    const historyRecords: Array<{ action: string; oldValue: string; newValue: string }> = [];

    if (updates.status && updates.status !== ticket.status) {
      historyRecords.push({
        action: 'estado_changed',
        oldValue: ticket.status,
        newValue: updates.status,
      });
    }

    if (updates.priority && updates.priority !== ticket.priority) {
      historyRecords.push({
        action: 'priority_changed',
        oldValue: ticket.priority,
        newValue: updates.priority,
      });
    }

    if (updates.assignedToId && updates.assignedToId !== ticket.assignedTo) {
      historyRecords.push({
        action: 'assigned',
        oldValue: ticket.assignedTo || '',
        newValue: updates.assignedToId,
      });
    }

    // Update ticket
    const updatedTicket = await pb.collection('tickets').update(id, updates);

    // Create history records
    for (const record of historyRecords) {
      await pb.collection('ticket_history').create({
        ticket: id,
        user: user.id,
        action: record.action,
        oldValue: record.oldValue,
        newValue: record.newValue,
      });
    }

    return NextResponse.json(updatedTicket, { status: 200 });
  } catch (error) {
    console.error('Update ticket error:', error);
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 });
  }
}

// DELETE /api/tickets/[id] - Delete a ticket
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const accessToken = request.cookies.get('access_token')?.value;
    if (!accessToken) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    const user = await verifyToken(accessToken);
    if (!user) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    // Get ticket
    const ticket = await pb.collection('tickets').getOne(id);

    // Check access - client can only delete their own tickets in "nuevo" status
    if (user.role === 'cliente') {
      if (ticket.client !== user.id) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
      }
      if (ticket.status !== 'nuevo') {
        return NextResponse.json({ error: 'No se puede eliminar un ticket que no está en estado nuevo' }, { status: 403 });
      }
    }

    // Delete ticket
    await pb.collection('tickets').delete(id);

    return NextResponse.json({ message: 'Ticket eliminado' }, { status: 200 });
  } catch (error) {
    console.error('Delete ticket error:', error);
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 });
  }
}
