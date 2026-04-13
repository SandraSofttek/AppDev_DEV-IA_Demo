import { NextResponse } from 'next/server';
import { z } from 'zod';
import PocketBase from 'pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

const pbUrl = process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090';
const adminEmail = process.env.POCKETBASE_ADMIN_EMAIL || 'sandra.pineda@softtek.com';
const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD || 'Pocketbase123!';

// Request validation schema
const reassignSchema = z.object({
  new_agent_id: z.string().min(1, 'ID de agente requerido'),
});

// POST /api/tickets/[id]/reassign - Reassign ticket to another agent (GTA-05)
export async function POST(request: NextRequest, { params }: { params: Promise<{ ticketId: string }> }) {
  try {
    const { ticketId: id } = await params;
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

    // Create admin auth
    const pbServer = new PocketBase(pbUrl);
    await pbServer.admins.authWithPassword(adminEmail, adminPassword);

    // Get the ticket
    const ticket = await pbServer.collection('tickets').getOne(id, {
      expand: 'department',
    });

    // Get the new agent
    const newAgent = await pbServer.collection('users').getOne(new_agent_id);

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
    const updatedTicket = await pbServer.collection('tickets').update(id, {
      assignedTo: new_agent_id,
    });

    // Record in history (if collection exists)
    try {
      await pbServer.collection('ticket_history').create({
        ticket_id: id,
        changed_by: user.id,
        field_changed: 'assignedTo',
        old_value: oldAgentId,
        new_value: new_agent_id,
      });
    } catch (historyError) {
      console.warn('Could not record history:', historyError);
    }

    // Return updated ticket with expansions
    const result = await pbServer.collection('tickets').getOne(id, {
      expand: 'department,client,assignedTo',
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('Reassign ticket error:', error);
    return NextResponse.json({ error: 'Error al reasignar el ticket' }, { status: 500 });
  }
}