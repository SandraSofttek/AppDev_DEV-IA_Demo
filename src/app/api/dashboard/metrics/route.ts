import { NextResponse } from 'next/server';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// GET /api/dashboard/metrics - Get tickets by status and priority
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

    // Only supervisors can access dashboard metrics
    if (user.role !== 'supervisor') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    // Get tickets grouped by status
    const statusOptions = ['nuevo', 'en_proceso', 'en_espera', 'resuelto', 'cerrado'];
    const ticketsByStatus: Record<string, number> = {};

    for (const status of statusOptions) {
      const result = await pb.collection('tickets').getList(1, 1, {
        filter: `status="${status}"`,
      });
      ticketsByStatus[status] = result.totalItems;
    }

    // Get tickets grouped by priority
    const priorityOptions = ['baja', 'media', 'alta', 'critica'];
    const ticketsByPriority: Record<string, number> = {};

    for (const priority of priorityOptions) {
      const result = await pb.collection('tickets').getList(1, 1, {
        filter: `priority="${priority}"`,
      });
      ticketsByPriority[priority] = result.totalItems;
    }

    // Calculate average resolution time
    // Get resolved tickets with resolvedAt timestamp
    const resolvedTickets = await pb.collection('tickets').getList(1, 1000, {
      filter: 'status="resuelto" && resolvedAt != null',
      sort: '-resolvedAt',
    });

    let averageResolutionHours = 0;
    if (resolvedTickets.items.length > 0) {
      let totalHours = 0;
      let count = 0;

      for (const ticket of resolvedTickets.items) {
        if (ticket.createdAt && ticket.resolvedAt) {
          const created = new Date(ticket.createdAt);
          const resolved = new Date(ticket.resolvedAt);
          const hours = (resolved.getTime() - created.getTime()) / (1000 * 60 * 60);
          totalHours += hours;
          count++;
        }
      }

      averageResolutionHours = count > 0 ? totalHours / count : 0;
    }

    return NextResponse.json({
      ticketsByStatus,
      ticketsByPriority,
      averageResolutionHours: Math.round(averageResolutionHours * 10) / 10,
    });
  } catch (error) {
    console.error('Error fetching dashboard metrics:', error);
    return NextResponse.json(
      { error: 'Error al obtener métricas' },
      { status: 500 }
    );
  }
}