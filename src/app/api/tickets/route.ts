import { NextResponse } from 'next/server';
import { z } from 'zod';
import PocketBase from 'pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// Create a fresh PB instance for server-side queries (no auth state)
const pbServer = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');

// Validation schema for creating a ticket
const createTicketSchema = z.object({
  title: z.string().min(1, 'Título es requerido').max(200, 'Título muy largo'),
  description: z.string().min(1, 'Descripción es requerida'),
  category: z.enum(['hardware', 'software', 'red', 'otros']),  // Cambia a minúsculas para coincidir con el frontend
  priority: z.enum(['baja', 'media', 'alta', 'critica']),
  department: z.string().min(1, 'Departamento es requerido'),
});

// Helper to generate ticket number
async function generateTicketNumber(): Promise<string> {
  const year = new Date().getFullYear();

  try {
    const adminEmail = process.env.POCKETBASE_ADMIN_EMAIL || 'sandra.pineda@softtek.com';
    const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD || 'Pocketbase123!';
    const pbUrl = process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090';

    // Step 1: Authenticate as admin
    const authRes = await fetch(`${pbUrl}/api/collections/_superusers/auth-with-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity: adminEmail, password: adminPassword }),
    });

    if (!authRes.ok) {
      console.error('[TICKET-NUMBER] Admin auth failed:', await authRes.text());
      throw new Error('Admin auth failed');
    }

    const authData = await authRes.json();
    const token = authData.token;

    // Step 2: Query ALL tickets without parameters
    const ticketsRes = await fetch(`${pbUrl}/api/collections/tickets/records`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });

    if (!ticketsRes.ok) {
      console.error('[TICKET-NUMBER] Tickets query failed:', ticketsRes.status, await ticketsRes.text());
      throw new Error(`Tickets query failed: ${ticketsRes.status}`);
    }

    const ticketsData = await ticketsRes.json();
    const items = ticketsData.items || [];

    // Find the maximum ticket number by parsing ticketNumber field directly
    let maxNumber = 0;
    for (const ticket of items) {
      const num = ticket.ticketNumber;
      if (num && num.startsWith(`TKT-${year}-`)) {
        const numPart = num.split('-')[2]; // e.g., "00002"
        const numVal = parseInt(numPart, 10);
        if (!isNaN(numVal) && numVal > maxNumber) {
          maxNumber = numVal;
        }
      }
    }

    const newNumber = maxNumber + 1;
    const result = `TKT-${year}-${String(newNumber).padStart(5, '0')}`;
    return result;
  } catch (error) {
    console.error('[TICKET-NUMBER] Error:', error);
  }

  const fallback = `TKT-${year}-00001`;
  console.log(`[TICKET-NUMBER] Using fallback: ${fallback}`);
  return fallback;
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
    const department = searchParams.get('department');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');
    const assignedTo = searchParams.get('assignedTo');

    // Build filter based on role and view type - simplified for now
    let filter = '';
    
    // Skip complex filters for now - just get all tickets and filter client-side
    // if (user.role === 'cliente') {
    //   filter = `client = ${user.id}`;
    // }

    try {
      // Get admin token to bypass listRule (our JWT isn't recognized by PB SDK)
      const adminEmail = process.env.POCKETBASE_ADMIN_EMAIL || 'sandra.pineda@softtek.com';
      const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD || 'Pocketbase123!';
      const adminPb = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');
      await adminPb.collection('_superusers').authWithPassword(adminEmail, adminPassword);

      // Use admin to get all tickets, then filter client-side
      const allTickets = await adminPb.collection('tickets').getFullList({
        expand: 'department,createdBy,assignedTo',
      });

      // Client-side filtering for cliente role
      let filtered = allTickets;
      if (user.role === 'cliente') {
        filtered = allTickets.filter(t => t.createdBy === user.id);
      }
      
      // Apply view filter based on user role
      if (view === 'assigned' && user.role === 'agente') {
        filtered = filtered.filter(t => t.assignedTo === user.id);
      } else if (view === 'department' && user.role === 'agente') {
        filtered = filtered.filter(t => !t.assignedTo);
      }
      
      // Apply other filters
      if (status) {
        const statuses = status.split(',');
        filtered = filtered.filter(t => statuses.includes(t.status));
      }
      if (priority) {
        const priorities = priority.split(',');
        filtered = filtered.filter(t => priorities.includes(t.priority));
      }
      if (category) {
        filtered = filtered.filter(t => t.category === category);
      }
      if (search) {
        const searchLower = search.toLowerCase();
        filtered = filtered.filter(t => 
          t.title.toLowerCase().includes(searchLower) ||
          t.description.toLowerCase().includes(searchLower) ||
          t.ticketNumber.toLowerCase().includes(searchLower)
        );
      }
      
      // Filter by department
      if (department) {
        filtered = filtered.filter(t => t.department === department);
      }
      
      // Filter by date range
      if (dateFrom) {
        const fromDate = new Date(dateFrom);
        fromDate.setHours(0, 0, 0, 0);
        filtered = filtered.filter(t => new Date(t.created) >= fromDate);
      }
      if (dateTo) {
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999);
        filtered = filtered.filter(t => new Date(t.created) <= toDate);
      }
      
      // Filter by assigned agent
      if (assignedTo) {
        filtered = filtered.filter(t => t.assignedTo === assignedTo);
      }
      
      // Manual pagination
      const start = (page - 1) * perPage;
      const paginatedItems = filtered.slice(start, start + perPage);

      // Map PocketBase fields to frontend expectations
      const mappedItems = paginatedItems.map(ticket => ({
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        title: ticket.title,
        status: ticket.status,
        priority: ticket.priority,
        category: ticket.category,
        createdAt: ticket.created || new Date().toISOString(),
        updatedAt: ticket.updated || new Date().toISOString(),
        departmentName: ticket.expand?.department?.name,
        assignedTo: ticket.assignedTo || null,
        expand: ticket.expand,
      }));

      return NextResponse.json({
        items: mappedItems,
        totalItems: filtered.length,
        totalPages: Math.ceil(filtered.length / perPage),
        page,
        perPage,
      }, { status: 200 });
    } catch (err: any) {
      console.error('PB Error:', err?.message || err);
      return NextResponse.json({ error: 'Error en el servidor', details: err?.message || String(err) }, { status: 500 });
    }

    // Add status filter
    if (status) {
      const statuses = status.split(',');
      if (filter) filter += ' && ';
      filter += `(${statuses.map(s => `status = "${s}"`).join(' || ')})`;
    }

    // Add priority filter
    if (priority) {
      const priorities = priority.split(',');
      if (filter) filter += ' && ';
      filter += `(${priorities.map(p => `priority = "${p}"`).join(' || ')})`;
    }

    // Add category filter
    if (category) {
      if (filter) filter += ' && ';
      filter += `category = "${category}"`;
    }

    // Add search filter
    if (search) {
      if (filter) filter += ' && ';
      filter += `(title ~ "${search}" || description ~ "${search}" || ticketNumber ~ "${search}")`;
    }

    console.log('Filter string:', filter);

    // Test with simplest possible query
    try {
      console.log('Attempting PB query...');
      const tickets = await pbServer.collection('tickets').getFullList();
      console.log('Tickets found:', tickets.length);
      return NextResponse.json({ items: tickets, totalItems: tickets.length }, { status: 200 });
    } catch (err: any) {
      console.error('PB Error:', err?.message || err);
      console.error('PB Error data:', err?.data);
      return NextResponse.json({ error: 'Error en el servidor', details: err?.message || String(err) }, { status: 500 });
    }
  } catch (error) {
    console.error('Get tickets error:', error);
    return NextResponse.json({ error: 'Error en el servidor', details: String(error) }, { status: 500 });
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

    // All authenticated users can create tickets (cliente, agente, supervisor)
    // The client field will be set based on role

    // Support both JSON and FormData
    const contentType = request.headers.get('content-type') || '';
    let body: any;
    let attachmentFiles: File[] = [];

    if (contentType.includes('application/json')) {
      body = await request.json();
    } else if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      body = {
        title: formData.get('title') as string,
        description: formData.get('description') as string,
        category: formData.get('category') as string,
        priority: formData.get('priority') as string,
        department: formData.get('department') as string,
      };
      attachmentFiles = (formData.getAll('attachments') as File[]).filter(f => f.size > 0).slice(0, 3);
    } else {
      return NextResponse.json({ error: 'Tipo de contenido no soportado' }, { status: 400 });
    }

    // Validate input
    const validation = createTicketSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { title, description, category, priority, department } = validation.data;

    const adminEmail = process.env.POCKETBASE_ADMIN_EMAIL || 'sandra.pineda@softtek.com';
    const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD || 'Pocketbase123!';
    const pbUrl = process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090';

    const adminAuthRes = await fetch(`${pbUrl}/api/collections/_superusers/auth-with-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity: adminEmail, password: adminPassword }),
    });

    if (!adminAuthRes.ok) {
      return NextResponse.json({ error: 'Admin auth failed' }, { status: 500 });
    }

    const adminData = await adminAuthRes.json();
    const adminToken = adminData.token;

    const ticketNumber = await generateTicketNumber();

    const ticketRes = await fetch(`${pbUrl}/api/collections/tickets/records`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${adminToken}` },
      body: (() => {
        const pbFormData = new FormData();
        pbFormData.append('title', title);
        pbFormData.append('description', description);
        pbFormData.append('category', category);
        pbFormData.append('priority', priority);
        pbFormData.append('department', department);
        pbFormData.append('ticketNumber', ticketNumber);
        pbFormData.append('status', 'nuevo');
        pbFormData.append('createdBy', user.id);
        return pbFormData;
      })(),
    });

    if (!ticketRes.ok) {
      const errText = await ticketRes.text();
      console.error('Create ticket failed:', ticketRes.status, errText);
      return NextResponse.json({ error: 'Error al crear ticket', details: errText }, { status: 500 });
    }

    const createdTicket = await ticketRes.json();

    if (attachmentFiles.length > 0) {
      const updateFormData = new FormData();
      attachmentFiles.forEach((file) => {
        updateFormData.append('attachments', file);
      });

      const updateRes = await fetch(`${pbUrl}/api/collections/tickets/records/${createdTicket.id}`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${adminToken}` },
        body: updateFormData,
      });

      if (updateRes.ok) {
        const updatedTicket = await updateRes.json();
        return NextResponse.json(updatedTicket, { status: 201 });
      }
    }

    return NextResponse.json(createdTicket, { status: 201 });
  } catch (error) {
    console.error('Create ticket error:', error);
    console.error('Error details:', error instanceof Error ? error.message : String(error));
    console.error('Error data:', (error as any)?.data);
    return NextResponse.json({ error: 'Error en el servidor', details: String(error) }, { status: 500 });
  }
}
