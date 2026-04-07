import { NextResponse } from 'next/server';
import { z } from 'zod';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// Request validation schema
const reassignSchema = z.object({
  new_agent_id: z.string().min(1, 'ID de agente requerido'),
});

// POST /api/tickets/[id]/reassign - Reassign ticket to another agent (GTA-05)
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

    // Verify role is agent or supervisor
    if (user.role !== 'agente' && user.role !== 'supervisor') {
      return NextResponse.json({ error: 'Solo agentes pueden reasignar tickets' }, { status: 403 });
    }

    // Validate request body
    const body = await request.json();
    const validation = reassignSchema.safeParse(body);
    
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { new_agent_id } = validation.data;

    // Get the ticket
    const ticket = await pb.collection('tickets').getOne(id, {
      expand: 'department',
    });

    // Get the new agent
    const newAgent = await pb.collection('users').getOne(new_agent_id);

    // Verify new agent has role=agente
    if (newAgent.role !== 'agente') {
      return NextResponse.json({ error: 'Solo se puede reasignar a un agente' }, { status: 400 });
    }

    // Verify departments match
    if (ticket.department && newAgent.department !== ticket.department) {
      return NextResponse.json({ error: 'Solo se puede reasignar a un agente del mismo departamento' }, { status: 400 });
    }

    // Verify current user has access (owns the ticket or is supervisor)
    const isOwner = user.role === 'agente' && ticket.assignedTo === user.id;
    const isSupervisor = user.role === 'supervisor';
    
    if (!isOwner && !isSupervisor) {
      return NextResponse.json({ error: 'No tienes permiso para reasignar este ticket' }, { status: 403 });
    }

    const oldAgentId = ticket.assignedTo || '';

    // Reassign ticket to new agent
    const updatedTicket = await pb.collection('tickets').update(id, {
      assignedTo: new_agent_id,
    });

    // Record in history
    await pb.collection('ticket_history').create({
      ticket: id,
      user: user.id,
      action: 'assigned',
      oldValue: oldAgentId,
      newValue: new_agent_id,
    });

    // Return updated ticket with expansions
    const result = await pb.collection('tickets').getOne(id, {
      expand: 'department,client,assignedTo',
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('Reassign ticket error:', error);
    return NextResponse.json({ error: 'Error al reasignar el ticket' }, { status: 500 });
  }
}