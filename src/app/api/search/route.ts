import { NextResponse } from 'next/server';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// GET /api/search - Search tickets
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
    const page = parseInt(searchParams.get('page') || '1', 10);
    const perPage = parseInt(searchParams.get('perPage') || '10', 10);
    const search = searchParams.get('search') || '';
    const ticketNumber = searchParams.get('ticket_number') || '';
    const status = searchParams.get('status') || '';
    const priority = searchParams.get('priority') || '';
    const category = searchParams.get('category') || '';

    // Build filter based on role
    let roleFilter = '';
    if (user.role === 'cliente') {
      roleFilter = `client="${user.id}"`;
    } else if (user.role === 'agente') {
      roleFilter = `assignedTo="${user.id}" || departmentId="${user.departmentId}"`;
    }

    // Build search filter
    let searchFilter = '';

    if (ticketNumber) {
      searchFilter = `ticketNumber="${ticketNumber}"`;
    } else if (search) {
      searchFilter = `(title ~ "${search}" || description ~ "${search}")`;
    }

    // Build status filter
    let statusFilter = '';
    if (status) {
      const statuses = status.split(',');
      statusFilter = `(${statuses.map(s => `status="${s}"`).join(' || ')})`;
    }

    // Build priority filter
    let priorityFilter = '';
    if (priority) {
      const priorities = priority.split(',');
      priorityFilter = `(${priorities.map(p => `priority="${p}"`).join(' || ')})`;
    }

    // Build category filter
    let categoryFilter = '';
    if (category) {
      categoryFilter = `category="${category}"`;
    }

    // Combine all filters
    const filters = [roleFilter, searchFilter, statusFilter, priorityFilter, categoryFilter].filter(Boolean);
    const filter = filters.filter(f => f).join(' && ');

    const tickets = await pb.collection('tickets').getList(page, perPage, {
      sort: '-created',
      filter: filter || undefined,
      expand: 'department,client,assignedTo',
    });

    return NextResponse.json(tickets, { status: 200 });
  } catch (error) {
    console.error('Search tickets error:', error);
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 });
  }
}
