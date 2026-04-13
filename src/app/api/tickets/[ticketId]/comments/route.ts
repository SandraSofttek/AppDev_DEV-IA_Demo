import { NextResponse } from 'next/server';
import { z } from 'zod';
import PocketBase from 'pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

const pbServer = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');

// Validation schema for creating a comment
const createCommentSchema = z.object({
  content: z.string().min(1, 'Contenido es requerido'),
  isInternal: z.boolean().default(false),
});

// GET /api/tickets/[id]/comments - Get comments for a ticket
export async function GET(request: NextRequest, { params }: { params: Promise<{ ticketId: string }> }) {
  try {
    const { ticketId: id } = await params;
    const accessToken = request.cookies.get('access_token')?.value;
    if (!accessToken) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    const user = await verifyToken(accessToken);
    if (!user) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    // Create fresh PB instance
    const pb = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');
    
    // Get all comments - just get all and filter
    console.log('Fetching all comments for ticket:', id);
    const allComments = await pb.collection('comments').getFullList({
      sort: '-created',
      expand: 'authorId',
    });
    console.log('Total comments:', allComments.length);
    console.log('Sample comment:', allComments[0]);

    // Filter by ticket and role, and map expand fields for frontend compatibility
    let filtered = allComments.filter(c => c.ticketId === id).map(c => ({
      ...c,
      esInterno: c.isInternal ?? c.esInterno ?? false,
      expand: c.expand ? {
        author: c.expand.authorId,
      } : c.expand,
    }));
    console.log('Filtered by ticket:', filtered.length);
    console.log('Comments data:', JSON.stringify(filtered, null, 2));

    // If client, only show non-internal comments
    if (user.role === 'cliente') {
      console.log('User is cliente, filtering out internal comments');
      filtered = filtered.filter(c => c.isInternal !== true);
    }

    console.log('Final filtered comments:', filtered.length);

    return NextResponse.json({ items: filtered, totalItems: filtered.length }, { status: 200 });
  } catch (error: any) {
    console.error('Get comments error:', error);
    return NextResponse.json({ error: 'Error en el servidor', details: error?.message }, { status: 500 });
  }
}

// POST /api/tickets/[id]/comments - Create a comment
export async function POST(request: NextRequest, { params }: { params: Promise<{ ticketId: string }> }) {
  try {
    const { ticketId: id } = await params;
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

    const { content, isInternal } = validation.data;

    // Only agents/supervisors can create internal comments
    if (isInternal && user.role === 'cliente') {
      return NextResponse.json({ error: 'No autorizado para comentarios internos' }, { status: 403 });
    }

    console.log('Creating comment with:', { ticketId: id, authorId: user.id, content, isInternal });

    // Create fresh PB instance
    const pb = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');

    // Create comment - use field names as defined in PocketBase schema
    const comment = await pb.collection('comments').create({
      ticketId: id,
      authorId: user.id,
      content,
      isInternal: isInternal || false,
    });

    console.log('Comment created successfully:', comment);
    return NextResponse.json(comment, { status: 201 });
  } catch (error: any) {
    console.error('Create comment error:', error);
    console.error('Error data:', error?.data);
    return NextResponse.json({ error: 'Error en el servidor', details: error?.message }, { status: 500 });
  }
}
