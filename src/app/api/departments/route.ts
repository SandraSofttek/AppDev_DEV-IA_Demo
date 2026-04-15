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

// GET /api/departments - List departments with optional filter by active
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

    const { searchParams } = new URL(request.url);
    const activeFilter = searchParams.get('active');
    const userRole = user.role;

    // Supervisors can see all departments (with optional filter)
    // Other users only see active departments
    let filter = '';
    if (userRole !== 'supervisor') {
      filter = 'active = true';
    } else if (activeFilter !== null) {
      filter = `active = ${activeFilter === 'true'}`;
    }

    const pb = await getAdminPB();
    const departments = await pb.collection('departments').getList(1, 50, {
      filter,
      sort: 'name',
    });

    return NextResponse.json({
      items: departments.items.map(dept => ({
        id: dept.id,
        name: dept.name,
        description: dept.description,
        contactEmail: dept.contactEmail,
        active: dept.active,
        createdAt: dept.createdAt,
        updatedAt: dept.updatedAt,
      })),
      totalItems: departments.totalItems,
      totalPages: departments.totalPages,
      page: departments.page,
      perPage: departments.perPage,
    });
  } catch (error) {
    console.error('Error fetching departments:', error);
    return NextResponse.json(
      { error: 'Error al obtener departamentos' },
      { status: 500 }
    );
  }
}

// POST /api/departments - Create new department
export async function POST(request: NextRequest) {
  try {
    const accessToken = request.cookies.get('access_token')?.value;
    if (!accessToken) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    const user = await verifyToken(accessToken);
    if (!user) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    // Only supervisors can create departments
    if (user.role !== 'supervisor') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, contactEmail, active = true } = body;

    // Validate required fields
    if (!name || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'El nombre es requerido' },
        { status: 400 }
      );
    }

    if (name.length > 100) {
      return NextResponse.json(
        { error: 'El nombre no puede exceder 100 caracteres' },
        { status: 400 }
      );
    }

    // Validate email format if provided
    if (contactEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(contactEmail)) {
        return NextResponse.json(
          { error: 'El correo electrónico no es válido' },
          { status: 400 }
        );
      }
    }

    // Create department
    const pb = await getAdminPB();
    const department = await pb.collection('departments').create({
      name: name.trim(),
      description: description?.trim() || '',
      contactEmail: contactEmail || '',
      active,
    });

    return NextResponse.json(department, { status: 201 });
  } catch (error) {
    console.error('Error creating department:', error);
    return NextResponse.json(
      { error: 'Error al crear departamento' },
      { status: 500 }
    );
  }
}
