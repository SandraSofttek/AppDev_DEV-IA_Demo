import { NextResponse } from 'next/server';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// GET /api/dashboard/old-tickets - Get tickets open for more than 7 days
export async function GET(request: NextRequest) {
  try {
    const accessToken = request.cookies.get('access_token')?.value;
    if (!accessToken) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    const user = await verifyToken(accessToken);
    if (!user) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    // Only supervisors can access old tickets
    if (user.role !== 'supervisor') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    // Calculate date 7 days ago
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const sevenDaysAgoStr = sevenDaysAgo.toISOString();

    // Get tickets created before 7 days ago AND not closed
    const oldTickets = await pb.collection('tickets').getList(1, 50, {
      filter: `createdAt < "${sevenDaysAgoStr}" && status != "cerrado"`,
      sort: 'createdAt',
      expand: 'assignedTo',
    });

    return NextResponse.json({
      items: oldTickets.items.map(ticket => ({
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        title: ticket.title,
        status: ticket.status,
        priority: ticket.priority,
        createdAt: ticket.createdAt,
        assignedTo: ticket.expand?.assignedTo
          ? {
              id: ticket.expand.assignedTo.id,
              firstName: ticket.expand.assignedTo.firstName,
              lastName: ticket.expand.assignedTo.lastName,
              email: ticket.expand.assignedTo.email,
            }
          : null,
      })),
      totalItems: oldTickets.totalItems,
    });
  } catch (error) {
    console.error('Error fetching old tickets:', error);
    return NextResponse.json(
      { error: 'Error al obtener tickets antiguos' },
      { status: 500 }
    );
  }
}