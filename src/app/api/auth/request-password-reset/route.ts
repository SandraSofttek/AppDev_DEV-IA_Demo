import { NextResponse } from 'next/server';
import { z } from 'zod';
import { pb } from '@/lib/pocketbase';

const requestResetSchema = z.object({
  email: z.string().email('Email inválido'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const validation = requestResetSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Email inválido' },
        { status: 400 }
      );
    }

    const { email } = validation.data;

    try {
      await pb.collection('users').requestPasswordReset(email);
    } catch (error: any) {
      if (error?.status === 400) {
        return NextResponse.json(
          { error: 'No se encontró un usuario con ese email' },
          { status: 404 }
        );
      }
      console.error('Password reset request error:', error);
    }

    return NextResponse.json({
      message: 'Se ha enviado un enlace de recuperación a tu correo electrónico'
    });
  } catch (error) {
    console.error('Password reset error:', error);
    return NextResponse.json(
      { error: 'Error en el servidor' },
      { status: 500 }
    );
  }
}
