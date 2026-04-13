import { NextResponse } from 'next/server';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { ticketId: id } = await params;
  console.log('ASSIGN: Starting for ticket:', id);
  
  const accessToken = request.cookies.get('access_token')?.value;
  console.log('ASSIGN: Token exists:', !!accessToken);
  
  if (!accessToken) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const user = await verifyToken(accessToken);
  console.log('ASSIGN: User:', user?.id, user?.role);

  if (!user) {
    return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
  }

  if (user.role !== 'agente' && user.role !== 'supervisor') {
    return NextResponse.json({ error: 'Solo agentes pueden tomar tickets' }, { status: 403 });
  }

  try {
    pb.authStore.save(accessToken, null);
    const ticket = await pb.collection('tickets').getOne(id);
    console.log('ASSIGN: Ticket:', ticket.id, ticket.status);

    if (ticket.status !== 'nuevo') {
      return NextResponse.json({ error: 'Solo se pueden tomar tickets en estado nuevo' }, { status: 400 });
    }

    if (ticket.assignedTo) {
      return NextResponse.json({ error: 'El ticket ya está asignado' }, { status: 400 });
    }

    console.log('ASSIGN: Updating ticket with assignedTo:', user.id);
    
    const updated = await pb.collection('tickets').update(id, {
      assignedTo: user.id,
      status: 'en_proceso',
    });
    
    console.log('ASSIGN: Updated:', updated.id);

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    console.error('ASSIGN ERROR:', error);
    return NextResponse.json({ 
      error: 'Error', 
      details: error instanceof Error ? error.message : String(error) 
    }, { status: 500 });
  }
}
