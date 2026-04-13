import { NextResponse } from 'next/server';
import { z } from 'zod';
import PocketBase from 'pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

const pbUrl = process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090';
const adminEmail = process.env.POCKETBASE_ADMIN_EMAIL || 'sandra.pineda@softtek.com';
const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD || 'Pocketbase123!';

// PRD state machine transitions
const validTransitions: Record<string, string[]> = {
  nuevo: ['en_proceso'],
  en_proceso: ['en_espera', 'resuelto'],
  en_espera: ['en_proceso'],
  resuelto: ['cerrado', 'reabierto'],
  reabierto: ['en_proceso'],
  cerrado: [],
};

const transitionSchema = z.object({
  new_status: z.enum(['nuevo', 'en_proceso', 'en_espera', 'resuelto', 'reabierto', 'cerrado']),
  reason: z.string().optional(),
});

export async function POST(request: NextRequest, { params }: { params: Promise<{ ticketId: string }> }) {
  const { ticketId: id } = await params;
  
  const accessToken = request.cookies.get('access_token')?.value;
  
  if (!accessToken) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const user = await verifyToken(accessToken);
  if (!user) {
    return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
  }

  if (user.role !== 'agente' && user.role !== 'supervisor') {
    return NextResponse.json({ error: 'Solo agentes pueden cambiar el estado' }, { status: 403 });
  }

  const body = await request.json();
  const validation = transitionSchema.safeParse(body);
  
  if (!validation.success) {
    return NextResponse.json(
      { error: 'Datos inválidos', details: validation.error.issues },
      { status: 400 }
    );
  }

  const { new_status, reason } = validation.data;

  try {
    const adminAuthRes = await fetch(`${pbUrl}/api/collections/_superusers/auth-with-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity: adminEmail, password: adminPassword }),
    });
    
    if (!adminAuthRes.ok) {
      return NextResponse.json({ error: 'Admin auth failed' }, { status: 500 });
    }

    const adminData = await adminAuthRes.json();
    const adminToken = adminData.token;
    
    const ticketRes = await fetch(`${pbUrl}/api/collections/tickets/records/${id}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` },
    });

    if (!ticketRes.ok) {
      return NextResponse.json({ error: 'Ticket no encontrado' }, { status: 404 });
    }

    const ticket = await ticketRes.json();
    const ticketData = ticket.data || ticket;
    const oldStatus = ticketData.status;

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

    if (user.role === 'agente' && ticketData.assignedTo && ticketData.assignedTo !== user.id) {
      return NextResponse.json({ error: 'Solo puedes cambiar el estado de tickets asignados a ti' }, { status: 403 });
    }

    const updateData: Record<string, unknown> = { status: new_status };
    if (new_status === 'resuelto') {
      updateData.closedAt = new Date().toISOString().split('T')[0];
    }

    const updateRes = await fetch(`${pbUrl}/api/collections/tickets/records/${id}`, {
      method: 'PATCH',
      headers: { 
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updateData),
    });

    if (!updateRes.ok) {
      const err = await updateRes.json();
      return NextResponse.json({ error: err.message || 'Error al actualizar' }, { status: 500 });
    }

    await fetch(`${pbUrl}/api/collections/ticket_history/records`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ticket_id: id,
        changed_by: user.id,
        field_changed: 'status',
        old_value: oldStatus,
        new_value: new_status,
      }),
    });

    const resultRes = await fetch(`${pbUrl}/api/collections/tickets/records/${id}?expand=department,createdBy,assignedTo`, {
      headers: { 'Authorization': `Bearer ${adminToken}` },
    });

    const result = await resultRes.json();
    const resultData = result.data || result;

    return NextResponse.json(resultData, { status: 200 });
  } catch (error) {
    console.error('Transition ticket error:', error);
    return NextResponse.json({ error: 'Error al cambiar el estado del ticket' }, { status: 500 });
  }
}