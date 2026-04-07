import { NextResponse } from 'next/server';
import { z } from 'zod';
import { pb } from '@/lib/pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// Validation schema for creating a ticket
const createTicketSchema = z.object({
  title: z.string().min(1, 'Título es requerido').max(200, 'Título muy largo'),
  description: z.string().min(1, 'Descripción es requerida'),
  category: z.enum(['hardware', 'software', 'red', 'otro']),
  priority: z.enum(['baja', 'media', 'alta', 'critica']),
  departmentId: z.string().min(1, 'Departamento es requerido'),
});

// Helper to generate ticket number
async function generateTicketNumber(): Promise<string> {
  const year = new Date().getFullYear();
  
  try {
    // Get last ticket of the year
    const lastTicket = await pb.collection('tickets').getList(1, 1, {
      sort: '-created',
      filter: `ticketNumber ~ "TKT-${year}-"`,
    });

    if (lastTicket.totalItems > 0) {
      const lastNumber = parseInt(lastTicket.items[0].ticketNumber.split('-')[2], 10);
      const newNumber = String(lastNumber + 1).padStart(5, '0');
      return `TKT-${year}-${newNumber}`;
    }
  } catch {
    // No tickets yet
  }

  return `TKT-${year}-00001`;
}

// GET /api/tickets - List tickets for the authenticated user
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
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const view = searchParams.get('view'); // assigned | department | all

    // Build filter
    let filter = '';
    
    // Filter by user role and view type
    if (user.role === 'cliente') {
      filter = `client="${user.id}"`;
    } else if (user.role === 'agente') {
      if (view === 'assigned') {
        // GTA-01: Agent's assigned tickets
        filter = `assignedTo="${user.id}"`;
      } else if (view === 'department') {
        // GTA-02: Unassigned tickets in agent's department
        filter = `assignedTo=null && departmentId="${user.departmentId}"`;
      } else if (view === 'all') {
        // All tickets in department (including assigned to others)
        filter = `departmentId="${user.departmentId}"`;
      } else {
        // Default: agent's assigned tickets
        filter = `assignedTo="${user.id}" || departmentId="${user.departmentId}"`;
      }
    } else if (user.role === 'supervisor') {
      if (view === 'assigned') {
        filter = `assignedTo="${user.id}"`;
      } else if (view === 'department') {
        filter = `departmentId="${user.departmentId}"`;
      }
      // Supervisor can see all by default
    }

    // Add status filter
    if (status) {
      const statuses = status.split(',');
      if (filter) filter += ' && ';
      filter += `(${statuses.map(s => `status="${s}"`).join(' || ')})`;
    }

    // Add priority filter
    if (priority) {
      const priorities = priority.split(',');
      if (filter) filter += ' && ';
      filter += `(${priorities.map(p => `priority="${p}"`).join(' || ')})`;
    }

    // Add category filter
    if (category) {
      if (filter) filter += ' && ';
      filter += `category="${category}"`;
    }

    // Add search filter
    if (search) {
      if (filter) filter += ' && ';
      filter += `(title ~ "${search}" || description ~ "${search}" || ticketNumber ~ "${search}")`;
    }

    const tickets = await pb.collection('tickets').getList(page, perPage, {
      sort: '-created',
      filter: filter || undefined,
      expand: 'department,client,assignedTo',
    });

    return NextResponse.json(tickets, { status: 200 });
  } catch (error) {
    console.error('Get tickets error:', error);
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 });
  }
}

// POST /api/tickets - Create a new ticket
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

    // Only clients can create tickets directly
    if (user.role !== 'cliente') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const body = await request.json();

    // Validate input
    const validation = createTicketSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { title, description, category, priority, departmentId } = validation.data;

    // Generate ticket number
    const ticketNumber = await generateTicketNumber();

    // Create ticket
    const ticket = await pb.collection('tickets').create({
      title,
      description,
      category,
      priority,
      departmentId,
      ticketNumber,
      status: 'nuevo',
      client: user.id,
      createdBy: user.id,
    });

    return NextResponse.json(ticket, { status: 201 });
  } catch (error) {
    console.error('Create ticket error:', error);
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 });
  }
}
