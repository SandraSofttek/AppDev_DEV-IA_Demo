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

// GET /api/users?role=agente&department=xxx - List agents or users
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

    // Allow agents and supervisors to get agent list
    if (user.role !== 'supervisor' && user.role !== 'agente') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    const department = searchParams.get('department');

    const pb = await getAdminPB();

    const filters: string[] = [];
    filters.push('active = true');
    
    if (role === 'agente') {
      filters.push(`role = "agente"`);
    } else if (role === 'cliente') {
      filters.push(`role = "cliente"`);
    }
    
    if (department) {
      filters.push(`department = "${department}"`);
    }

    const filter = filters.join(' && ');

    const users = await pb.collection('users').getList(1, 100, {
      filter,
      sort: 'firstName,lastName',
    });

    return NextResponse.json({
      items: users.items.map(u => ({
        id: u.id,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        active: u.active,
        department: u.department,
      })),
      totalItems: users.totalItems,
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'Error al obtener usuarios' },
      { status: 500 }
    );
  }
}
