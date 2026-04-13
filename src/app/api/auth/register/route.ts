import { NextResponse } from 'next/server';
import { z } from 'zod';
import { pb, getAuthFromCookie, type User } from '@/lib/pocketbase';
import { hashPassword, validatePasswordPolicy, generateToken, getAccessCookie, getRefreshCookie } from '@/lib/auth';

// Validation schema for registration
const registerSchema = z.object({
  email: z.string().email('Email inválido'),
  username: z.string().min(3, 'Username debe tener al menos 3 caracteres').max(50, 'Username muy largo'),
  firstName: z.string().min(1, 'Nombre es requerido').max(100, 'Nombre muy largo'),
  lastName: z.string().min(1, 'Apellido es requerido').max(100, 'Apellido muy largo'),
  password: z.string().min(1, 'Contraseña es requerida'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate input
    const validation = registerSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { email, username, firstName, lastName, password } = validation.data;

    // Validate password policy
    const passwordValidation = validatePasswordPolicy(password);
    if (!passwordValidation.valid) {
      return NextResponse.json(
        { error: 'Contraseña débil', details: passwordValidation.errors },
        { status: 400 }
      );
    }

    // Check if email already exists
    try {
      await pb.collection('users').getFirstListItem(`email="${email}"`);
      return NextResponse.json(
        { error: 'El email ya está registrado' },
        { status: 400 }
      );
    } catch {
      // Email is available
    }

    // Check if username already exists
    try {
      await pb.collection('users').getFirstListItem(`username="${username}"`);
      return NextResponse.json(
        { error: 'El username ya está en uso' },
        { status: 400 }
      );
    } catch {
      // Username is available
    }

    // Create user - pass raw password to PocketBase (it handles hashing internally)
    let user;
    try {
      user = await pb.collection('users').create({
        email,
        username,
        firstName,
        lastName,
        password, // PocketBase will hash this
        passwordConfirm: password,
        role: 'cliente', // Default role
        active: true,
      });
    } catch (createError) {
      const errorMsg = createError instanceof Error ? createError.message : String(createError);
      console.error('User creation error:', errorMsg);
      return NextResponse.json(
        { error: 'Error al crear usuario', details: errorMsg },
        { status: 500 }
      );
    }

    // Generate JWT token
    const token = await generateToken({
      id: user.id,
      email: user.email,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      role: 'cliente',
      active: true,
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
          role: 'cliente',
        },
      },
      { status: 201 }
    );

    // Set access token cookie
    response.headers.set('Set-Cookie', getAccessCookie(token));

    return response;
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Error en el servidor' },
      { status: 500 }
    );
  }
}
