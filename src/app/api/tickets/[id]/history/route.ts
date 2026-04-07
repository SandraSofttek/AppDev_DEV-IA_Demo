import { NextResponse } from 'next/server';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// GET /api/tickets/[id]/history - Get ticket history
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

    // Get ticket to verify access
    const ticket = await pb.collection('tickets').getOne(id);

    // Check access
    if (user.role === 'cliente' && ticket.client !== user.id) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    // Get history
    const history = await pb.collection('ticket_history').getList(1, 100, {
      filter: `ticket="${id}"`,
      sort: 'created',
      expand: 'user',
    });

    return NextResponse.json(history, { status: 200 });
  } catch (error) {
    console.error('Get history error:', error);
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 });
  }
}
