import { NextResponse } from 'next/server';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// GET /api/dashboard/agent-workload - Get workload by agent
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

    // Only supervisors can access agent workload
    if (user.role !== 'supervisor') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    // Get all agents
    const agents = await pb.collection('users').getList(1, 100, {
      filter: 'role="agente" && active=true',
      sort: 'firstName,lastName',
    });

    const agentWorkloads = [];

    for (const agent of agents.items) {
      // Get all tickets assigned to this agent
      const allTickets = await pb.collection('tickets').getList(1, 1, {
        filter: `assignedTo="${agent.id}"`,
      });
      const assignedCount = allTickets.totalItems;

      // Get open tickets (not closed)
      const openTickets = await pb.collection('tickets').getList(1, 1, {
        filter: `assignedTo="${agent.id}" && status != "cerrado"`,
      });
      const openCount = openTickets.totalItems;

      // Get resolved tickets
      const resolvedTickets = await pb.collection('tickets').getList(1, 1, {
        filter: `assignedTo="${agent.id}" && status="resuelto"`,
      });
      const resolvedCount = resolvedTickets.totalItems;

      // Calculate resolution rate
      const resolutionRate = assignedCount > 0
        ? Math.round((resolvedCount / assignedCount) * 100)
        : 0;

      agentWorkloads.push({
        id: agent.id,
        email: agent.email,
        firstName: agent.firstName,
        lastName: agent.lastName,
        assignedCount,
        openCount,
        resolvedCount,
        resolutionRate,
      });
    }

    return NextResponse.json({
      items: agentWorkloads,
      totalItems: agentWorkloads.length,
    });
  } catch (error) {
    console.error('Error fetching agent workload:', error);
    return NextResponse.json(
      { error: 'Error al obtener carga de trabajo' },
      { status: 500 }
    );
  }
}