import { NextResponse } from 'next/server';
import PocketBase from 'pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

async function getAdminPB() {
  const pb = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');
  const adminEmail = process.env.POCKETBASE_ADMIN_EMAIL || 'sandra.pineda@softtek.com';
  const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD || 'Pocketbase123!';
  await pb.admins.authWithPassword(adminEmail, adminPassword);
  return pb;
}

// GET /api/departments/:id/agents - List agents assigned to department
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

    // Only supervisors can list agents by department
    if (user.role !== 'supervisor') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const pb = await getAdminPB();

    // Check if department exists
    try {
      await pb.collection('departments').getOne(id);
    } catch {
      return NextResponse.json(
        { error: 'Departamento no encontrado' },
        { status: 404 }
      );
    }

    // Get agents in this department (role=agente)
    const agents = await pb.collection('users').getList(1, 100, {
      filter: `department="${id}" && role="agente" && active=true`,
      sort: 'firstName,lastName',
    });

    return NextResponse.json({
      items: agents.items.map(agent => ({
        id: agent.id,
        email: agent.email,
        firstName: agent.firstName,
        lastName: agent.lastName,
        active: agent.active,
      })),
      totalItems: agents.totalItems,
    });
  } catch (error) {
    console.error('Error fetching department agents:', error);
    return NextResponse.json(
      { error: 'Error al obtener agentes' },
      { status: 500 }
    );
  }
}

// POST /api/departments/:id/agents - Assign agent to department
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

    // Only supervisors can assign agents
    if (user.role !== 'supervisor') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const pb = await getAdminPB();

    // Check if department exists
    try {
      await pb.collection('departments').getOne(id);
    } catch {
      return NextResponse.json(
        { error: 'Departamento no encontrado' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { agentId } = body;

    if (!agentId) {
      return NextResponse.json(
        { error: 'El ID del agente es requerido' },
        { status: 400 }
      );
    }

    // Check if agent exists
    let agent;
    try {
      agent = await pb.collection('users').getOne(agentId);
    } catch {
      return NextResponse.json(
        { error: 'Agente no encontrado' },
        { status: 404 }
      );
    }

    // Verify agent has role=agente
    if (agent.role !== 'agente') {
      return NextResponse.json(
        { error: 'El usuario no es un agente válido' },
        { status: 400 }
      );
    }

    // Assign agent to department
    await pb.collection('users').update(agentId, { department: id });

    return NextResponse.json({ message: 'Agente asignado correctamente' });
  } catch (error) {
    console.error('Error assigning agent:', error);
    return NextResponse.json(
      { error: 'Error al asignar agente' },
      { status: 500 }
    );
  }
}

// DELETE /api/departments/:id/agents - Unassign agent from department
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

    if (user.role !== 'supervisor') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const pb = await getAdminPB();

    const body = await request.json();
    const { agentId } = body;

    if (!agentId) {
      return NextResponse.json(
        { error: 'El ID del agente es requerido' },
        { status: 400 }
      );
    }

    await pb.collection('users').update(agentId, { department: '' });

    return NextResponse.json({ message: 'Agente desasignado correctamente' });
  } catch (error) {
    console.error('Error unassigning agent:', error);
    return NextResponse.json(
      { error: 'Error al desasignar agente' },
      { status: 500 }
    );
  }
}