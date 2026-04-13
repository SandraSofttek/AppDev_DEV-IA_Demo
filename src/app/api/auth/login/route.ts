import { NextResponse } from 'next/server';
import { z } from 'zod';
import { pb } from '@/lib/pocketbase';
import { verifyPassword, generateToken, getAccessCookie, getRefreshCookie } from '@/lib/auth';

// Validation schema for login
const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Contraseña es requerida'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate input
    const validation = loginSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { email, password } = validation.data;

    // Find user by email and verify password using PocketBase auth
    let user;
    try {
      // Use PocketBase's built-in auth to verify password
      const authData = await pb.collection('users').authWithPassword(email, password);
      user = authData.record;
    } catch (error) {
      // Don't reveal if email exists
      return NextResponse.json(
        { error: 'Credenciales inválidas' },
        { status: 401 }
      );
    }

    // Generate JWT token
    const token = await generateToken({
      id: user.id,
      email: user.email,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      department: user.department || '',
      active: user.active,
      createdAt: user.created,
      updatedAt: user.updated,
    });

    // Create response with cookies
    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          department: user.department || '',
          active: user.active,
        },
      },
      { status: 200 }
    );

    // Set access token cookie
    response.headers.set('Set-Cookie', getAccessCookie(token));

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Error en el servidor' },
      { status: 500 }
    );
  }
}
