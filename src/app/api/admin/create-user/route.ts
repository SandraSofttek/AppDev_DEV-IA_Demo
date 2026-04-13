import { NextResponse } from 'next/server';
import { z } from 'zod';
import PocketBase from 'pocketbase';

const pb = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');

const adminCreateSchema = z.object({
  email: z.string().email('Email inválido'),
  username: z.string().min(3, 'Username debe tener al menos 3 caracteres').max(50, 'Username muy largo'),
  firstName: z.string().min(1, 'Nombre es requerido').max(100, 'Nombre muy largo'),
  lastName: z.string().min(1, 'Apellido es requerido').max(100, 'Apellido muy largo'),
  password: z.string().min(8, 'Password mínimo 8 caracteres'),
  role: z.enum(['cliente', 'agente', 'supervisor']),
  department: z.string().optional(),
  secret: z.string(),
});

const ADMIN_SECRET = process.env.ADMIN_SECRET || 'admin-secret-change-me';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const validation = adminCreateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: validation.error.issues },
        { status: 400 }
      );
    }

    if (body.secret !== ADMIN_SECRET) {
      return NextResponse.json({ error: 'Secret inválido' }, { status: 403 });
    }

    const { email, username, firstName, lastName, password, role, department } = validation.data;

    try {
      await pb.collection('users').getFirstListItem(`email="${email}"`);
      return NextResponse.json({ error: 'El email ya está registrado' }, { status: 400 });
    } catch {
      // Email available
    }

    try {
      await pb.collection('users').getFirstListItem(`username="${username}"`);
      return NextResponse.json({ error: 'El username ya está en uso' }, { status: 400 });
    } catch {
      // Username available
    }

    const userData: any = {
      email,
      username,
      firstName,
      lastName,
      password,
      passwordConfirm: password,
      role,
      active: true,
    };

    if (department) {
      userData.department = department;
    }

    const user = await pb.collection('users').create(userData);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Admin create user error:', error);
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 });
  }
}
