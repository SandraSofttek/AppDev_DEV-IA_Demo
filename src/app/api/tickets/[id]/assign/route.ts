import { NextResponse } from 'next/server';
import { z } from 'zod';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// POST /api/tickets/[id]/assign - Agent takes an unassigned ticket (GTA-03)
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
      return NextResponse.json({ error: 'Solo agentes pueden tomar tickets' }, { status: 403 });
    }

    // Get the ticket
    const ticket = await pb.collection('tickets').getOne(id, {
      expand: 'department',
    });

    // Verify ticket is in "nuevo" status and has no agent assigned
    if (ticket.status !== 'nuevo') {
      return NextResponse.json({ error: 'Solo se pueden tomar tickets en estado nuevo' }, { status: 400 });
    }

    if (ticket.assignedTo) {
      return NextResponse.json({ error: 'El ticket ya está asignado' }, { status: 400 });
    }

    // Verify department match for agents (supervisors can take any)
    if (user.role === 'agente' && ticket.department) {
      const userDepartment = user.department;
      if (userDepartment !== ticket.department) {
        return NextResponse.json({ error: 'Solo puedes tomar tickets de tu departamento' }, { status: 403 });
      }
    }

    // Assign ticket to current agent and change status to en_proceso
    const updatedTicket = await pb.collection('tickets').update(id, {
      assignedTo: user.id,
      status: 'en_proceso',
    });

    // Record in history
    await pb.collection('ticket_history').create({
      ticket: id,
      user: user.id,
      action: 'assigned',
      oldValue: '',
      newValue: user.id,
    });

    await pb.collection('ticket_history').create({
      ticket: id,
      user: user.id,
      action: 'estado_changed',
      oldValue: 'nuevo',
      newValue: 'en_proceso',
    });

    // Return updated ticket with expansions
    const result = await pb.collection('tickets').getOne(id, {
      expand: 'department,client,assignedTo',
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('Assign ticket error:', error);
    return NextResponse.json({ error: 'Error al asignar el ticket' }, { status: 500 });
  }
}