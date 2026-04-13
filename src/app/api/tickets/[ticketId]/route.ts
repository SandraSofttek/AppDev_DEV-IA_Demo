import { NextResponse } from 'next/server';
import { z } from 'zod';
import PocketBase from 'pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// Create a fresh PB instance for server-side queries
const pbServer = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');

// Validation schema for updating a ticket
const updateTicketSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().min(1).optional(),
  category: z.enum(['hardware', 'software', 'red', 'otros']).optional(),
  priority: z.enum(['baja', 'media', 'alta', 'critica']).optional(),
  status: z.enum(['nuevo', 'en_proceso', 'en_espera', 'resuelto', 'reabierto', 'cerrado']).optional(),
  assignedToId: z.string().optional(),
});

// GET /api/tickets/[ticketId] - Get ticket details
export async function GET(request: NextRequest, { params }: { params: Promise<{ ticketId: string }> }) {
  const { ticketId: id } = await params;
  console.log('=== GET /api/tickets/[ticketId] called with id:', id);
  
  try {
    const accessToken = request.cookies.get('access_token')?.value;
    if (!accessToken) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    const user = await verifyToken(accessToken);
    if (!user) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    // Authenticate user for PocketBase API rules
    pbServer.authStore.save(accessToken, null);

    const adminEmail = process.env.POCKETBASE_ADMIN_EMAIL || 'sandra.pineda@softtek.com';
    const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD || 'Pocketbase123!';
    const pbUrl = process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090';

    const adminAuthRes = await fetch(`${pbUrl}/api/collections/_superusers/auth-with-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity: adminEmail, password: adminPassword }),
    });

    if (!adminAuthRes.ok) {
      return NextResponse.json({ error: 'Admin auth failed' }, { status: 500 });
    }
    const adminAuthData = await adminAuthRes.json();
    const adminToken = adminAuthData.token;

    const ticketRes = await fetch(`${pbUrl}/api/collections/tickets/records/${id}?expand=department,createdBy,assignedTo`, {
      headers: { 'Authorization': `Bearer ${adminToken}` },
    });

    if (!ticketRes.ok) {
      return NextResponse.json({ error: 'Ticket no encontrado' }, { status: 404 });
    }

    const ticket = await ticketRes.json();

    if (user.role === 'cliente' && ticket.createdBy !== user.id) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const ticketCreatedAt = ticket.created || new Date().toISOString();

    const attachments = (ticket.attachments || []).map((filename: string) => ({
      filename,
      url: `${pbUrl}/api/files/tickets/${ticket.id}/${filename}`,
    }));

    let comments: any[] = [];
    let history: any[] = [];
    try {
      const commentsRes = await fetch(`${pbUrl}/api/collections/comments/records?filter=ticketId='${id}'&sort=-created&expand=authorId`, {
        headers: { 'Authorization': `Bearer ${adminToken}` },
      });
      if (commentsRes.ok) {
        const commentsData = await commentsRes.json();
        const rawComments = commentsData.items || [];
        comments = rawComments.map((c: any) => ({
          ...c,
          esInterno: c.isInternal ?? c.esInterno ?? false,
          expand: c.expand ? {
            author: c.expand.authorId,
            ...(c.expand.authorId ? {} : c.expand),
          } : c.expand,
        }));
      }
    } catch (e) {
      console.error('Error getting comments:', e);
    }

    // Get history - use native fetch (the only method that works with ticket_history collection)
    try {
      const adminAuthRes = await fetch(`${pbUrl}/api/collections/_superusers/auth-with-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identity: adminEmail, password: adminPassword }),
      });
      const adminAuthData = await adminAuthRes.json();
      const adminToken = adminAuthData.token;
      
      const response = await globalThis.fetch(`${pbUrl}/api/collections/ticket_history/records`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${adminToken}` },
      });
      
      if (response.ok) {
        const historyData = await response.json();
        history = (historyData.items || [])
          .filter((item: any) => item.ticket_id === id)
          .map((item: any) => ({
            id: item.id,
            fieldChanged: item.field_changed,
            oldValue: item.old_value,
            newValue: item.new_value,
            createdAt: item.created,
          }));
      }
    } catch (e) {
      console.error('Error getting history:', e);
      history = [];
    }

    return NextResponse.json({
      ...ticket,
      createdAt: ticketCreatedAt,
      updatedAt: ticket.updated || new Date().toISOString(),
      departmentName: ticket.expand?.department?.name || '',
      attachments,
      comments,
      history,
    }, { status: 200 });

  } catch (error) {
    console.error('[HISTORY DEBUG] Outer catch error:', error);
    console.error('Get ticket error:', error);
    console.error('Error message:', error instanceof Error ? error.message : String(error));
    console.error('Error data:', (error as any)?.data);
    console.error('Error status:', (error as any)?.status);
    return NextResponse.json({ error: 'Ticket no encontrado', details: error instanceof Error ? error.message : String(error) }, { status: 404 });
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
    const ticket = await pbServer.collection('tickets').getOne(id);

    // Check access - client can only update their own tickets in "nuevo" status
    if (user.role === 'cliente') {
      if (ticket.createdBy !== user.id) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
      }
      if (ticket.status !== 'nuevo') {
        return NextResponse.json({ error: 'No se puede editar un ticket que no está en estado nuevo' }, { status: 403 });
      }
    }

    const body = await request.json();

    const validation = updateTicketSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: validation.error.issues },
        { status: 400 }
      );
    }

    const updates = validation.data;
    const historyRecords: Array<{ field_changed: string; old_value: string; new_value: string }> = [];

    if (updates.status && updates.status !== ticket.status) {
      historyRecords.push({
        field_changed: 'status',
        old_value: ticket.status,
        new_value: updates.status,
      });
    }

    if (updates.priority && updates.priority !== ticket.priority) {
      historyRecords.push({
        field_changed: 'priority',
        old_value: ticket.priority,
        new_value: updates.priority,
      });
    }

    if (updates.assignedToId && updates.assignedToId !== ticket.assignedTo) {
      historyRecords.push({
        field_changed: 'assignedTo',
        old_value: ticket.assignedTo || '',
        new_value: updates.assignedToId,
      });
    }

    // Update ticket
    const updatedTicket = await pbServer.collection('tickets').update(id, updates);

    for (const record of historyRecords) {
      await pbServer.collection('ticket_history').create({
        ticket_id: id,
        changed_by: user.id,
        field_changed: record.field_changed,
        old_value: record.old_value,
        new_value: record.new_value,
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
    const ticket = await pbServer.collection('tickets').getOne(id);

    // Check access - client can only delete their own tickets in "nuevo" status
    // Agents and supervisors can delete any ticket
    if (user.role === 'cliente') {
      if (ticket.createdBy !== user.id) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
      }
      if (ticket.status !== 'nuevo') {
        return NextResponse.json({ error: 'No se puede eliminar un ticket que no está en estado nuevo' }, { status: 403 });
      }
    }
    // agente and supervisor can delete any ticket

    // Delete ticket
    await pbServer.collection('tickets').delete(id);

    return NextResponse.json({ message: 'Ticket eliminado' }, { status: 200 });
  } catch (error) {
    console.error('Delete ticket error:', error);
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 });
  }
}
