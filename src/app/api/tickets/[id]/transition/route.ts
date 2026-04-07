import { NextResponse } from 'next/server';
import { z } from 'zod';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// Valid state transitions (GTA-04)
const validTransitions: Record<string, string[]> = {
  nuevo: ['en_proceso', 'cerrado'], // cerrado only for cancellation
  en_proceso: ['nuevo', 'en_espera', 'resuelto'],
  en_espera: ['en_proceso', 'resuelto'],
  resuelto: ['cerrado', 'reabierto'],
  reabierto: ['en_proceso', 'resuelto', 'cerrado'],
  cerrado: [],
};

// Request validation schema
const transitionSchema = z.object({
  new_status: z.enum(['nuevo', 'en_proceso', 'en_espera', 'resuelto', 'reabierto', 'cerrado']),
  reason: z.string().optional(),
});

// POST /api/tickets/[id]/transition - Change ticket status (GTA-04)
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
      return NextResponse.json({ error: 'Solo agentes pueden cambiar el estado' }, { status: 403 });
    }

    // Validate request body
    const body = await request.json();
    const validation = transitionSchema.safeParse(body);
    
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { new_status, reason } = validation.data;

    // Get the ticket
    const ticket = await pb.collection('tickets').getOne(id);

    const oldStatus = ticket.status;

    // Validate transition
    const allowedTransitions = validTransitions[oldStatus] || [];
    
    if (!allowedTransitions.includes(new_status)) {
      return NextResponse.json(
        { 
          error: `Transición no válida: no se puede cambiar de "${oldStatus}" a "${new_status}"`,
          allowed: allowedTransitions,
        },
        { status: 400 }
      );
    }

    // Verify agent owns the ticket (for agent role)
    if (user.role === 'agente' && ticket.assignedTo !== user.id) {
      return NextResponse.json({ error: 'Solo puedes cambiar el estado de tickets asignados a ti' }, { status: 403 });
    }

    // Update ticket status
    const updatedTicket = await pb.collection('tickets').update(id, {
      status: new_status,
    });

    // Record in history
    await pb.collection('ticket_history').create({
      ticket: id,
      user: user.id,
      action: 'estado_changed',
      oldValue: oldStatus,
      newValue: new_status,
    });

    // If resolved, set resolved_at timestamp
    if (new_status === 'resuelto') {
      await pb.collection('tickets').update(id, {
        resolvedAt: new Date().toISOString(),
      });
    }

    // Return updated ticket with expansions
    const result = await pb.collection('tickets').getOne(id, {
      expand: 'department,client,assignedTo',
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('Transition ticket error:', error);
    return NextResponse.json({ error: 'Error al cambiar el estado del ticket' }, { status: 500 });
  }
}