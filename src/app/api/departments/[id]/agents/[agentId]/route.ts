import { NextResponse } from 'next/server';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// DELETE /api/departments/:id/agents/:agentId - Unassign agent from department
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string; agentId: string }> }) {
  try {
    const { id, agentId } = await params;
    const accessToken = request.cookies.get('access_token')?.value;
    if (!accessToken) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    const user = await verifyToken(accessToken);
    if (!user) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    // Only supervisors can unassign agents
    if (user.role !== 'supervisor') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    // Check if department exists
    try {
      await pb.collection('departments').getOne(id);
    } catch {
      return NextResponse.json(
        { error: 'Departamento no encontrado' },
        { status: 404 }
      );
    }

    // Check if agent exists
    try {
      await pb.collection('users').getOne(agentId);
    } catch {
      return NextResponse.json(
        { error: 'Agente no encontrado' },
        { status: 404 }
      );
    }

    // Check if agent is actually assigned to this department
    const agent = await pb.collection('users').getOne(agentId);
    if (agent.department !== id) {
      return NextResponse.json(
        { error: 'El agente no está asignado a este departamento' },
        { status: 400 }
      );
    }

    // Unassign agent - set department to empty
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