import { NextResponse } from 'next/server';
import { z } from 'zod';
import PocketBase from 'pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

const pbUrl = process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090';
const adminEmail = process.env.POCKETBASE_ADMIN_EMAIL || 'sandra.pineda@softtek.com';
const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD || 'Pocketbase123!';

// Request validation schema
const prioritySchema = z.object({
  new_priority: z.enum(['baja', 'media', 'alta', 'critica']),
});

// PATCH /api/tickets/[id]/priority - Change ticket priority (GTA-06)
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ ticketId: string }> }) {
  const pbServer = new PocketBase(pbUrl);
  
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
      return NextResponse.json({ error: 'Solo agentes pueden cambiar la prioridad' }, { status: 403 });
    }

    // Validate request body
    const body = await request.json();
    const validation = prioritySchema.safeParse(body);
    
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { new_priority } = validation.data;

    // Auth as admin for PocketBase operations
    await pbServer.admins.authWithPassword(adminEmail, adminPassword);

    // Get the ticket
    const ticket = await pbServer.collection('tickets').getOne(id);

    const oldPriority = ticket.priority;

    // If agent, verify they own the ticket
    if (user.role === 'agente' && ticket.assignedTo !== user.id) {
      return NextResponse.json({ error: 'Solo puedes cambiar la prioridad de tickets asignados a ti' }, { status: 403 });
    }

    // Update ticket priority
    const updatedTicket = await pbServer.collection('tickets').update(id, {
      priority: new_priority,
    });

    // Record in history
    try {
      await pbServer.collection('ticket_history').create({
        ticket_id: id,
        changed_by: user.id,
        field_changed: 'priority',
        old_value: oldPriority,
        new_value: new_priority,
      });
    } catch (historyError) {
      console.error('History error:', historyError);
    }

    // Return updated ticket with expansions
    const result = await pbServer.collection('tickets').getOne(id, {
      expand: 'department,client,assignedTo',
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('Change priority error:', error);
    return NextResponse.json({ error: 'Error al cambiar la prioridad del ticket' }, { status: 500 });
  }
}