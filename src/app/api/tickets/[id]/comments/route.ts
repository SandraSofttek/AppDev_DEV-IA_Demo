import { NextResponse } from 'next/server';
import { z } from 'zod';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// Validation schema for creating a comment
const createCommentSchema = z.object({
  content: z.string().min(1, 'Contenido es requerido'),
  esInterno: z.boolean().default(false),
});

// GET /api/tickets/[id]/comments - Get comments for a ticket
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

    // Get ticket to verify access
    const ticket = await pb.collection('tickets').getOne(id);

    // Build filter based on role
    let filter = `ticket="${id}"`;
    
    // If client, only show non-internal comments
    if (user.role === 'cliente') {
      filter += ` && esInterno=false`;
    }

    const comments = await pb.collection('comments').getList(1, 100, {
      filter,
      sort: '-created',
      expand: 'author',
    });

    return NextResponse.json(comments, { status: 200 });
  } catch (error) {
    console.error('Get comments error:', error);
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 });
  }
}

// POST /api/tickets/[id]/comments - Create a comment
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

    const body = await request.json();

    // Validate input
    const validation = createCommentSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { content, esInterno } = validation.data;

    // Only agents/supervisors can create internal comments
    if (esInterno && user.role === 'cliente') {
      return NextResponse.json({ error: 'No autorizado para comentarios internos' }, { status: 403 });
    }

    // Create comment
    const comment = await pb.collection('comments').create({
      ticket: id,
      author: user.id,
      content,
      esInterno,
    });

    // Update ticket's updatedAt
    await pb.collection('tickets').update(id, {
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json(comment, { status: 201 });
  } catch (error) {
    console.error('Create comment error:', error);
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 });
  }
}
