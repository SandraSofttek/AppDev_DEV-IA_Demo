import { NextResponse } from 'next/server';
import { pbServer } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// GET /api/tickets/[id]/history - Get ticket history
export async function GET(request: NextRequest, { params }: { params: Promise<{ ticketId: string }> }) {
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

    // Get ticket to verify access (using pbServer with admin auth)
    const ticket = await pbServer.collection('tickets').getOne(id);

    // Check access
    if (user.role === 'cliente' && ticket.createdBy !== user.id) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    // Get history with admin auth
    const history = await pbServer.collection('ticket_history').getList(1, 100, {
      filter: `ticketId="${id}"`,
      sort: 'created',
      expand: 'changedBy',
    });

    return NextResponse.json(history, { status: 200 });
  } catch (error) {
    console.error('Get history error:', error);
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 });
  }
}
