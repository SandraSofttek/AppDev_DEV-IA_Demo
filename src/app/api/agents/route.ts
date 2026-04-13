import { NextResponse } from 'next/server';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// GET /api/agents - List agents in the same department (for reassignment dropdown)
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

    // Only agents and supervisors can list agents
    if (user.role !== 'agente' && user.role !== 'supervisor') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const department = searchParams.get('department');

    // Build filter - only agents in the same department
    let filter = `role="agente" && active=true`;

    if (department) {
      filter += ` && department="${department}"`;
    } else if (user.department) {
      // If no department specified, use current user's department
      filter += ` && department="${user.department}"`;
    }

    const agents = await pb.collection('users').getList(1, 100, {
      filter,
      sort: 'firstName,lastName',
    });

    return NextResponse.json(agents, { status: 200 });
  } catch (error) {
    console.error('Get agents error:', error);
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 });
  }
}