import { NextResponse } from 'next/server';
import PocketBase from 'pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

// Admin authentication helper for server-side queries
async function getAdminPB() {
  const pb = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');
  const adminEmail = process.env.POCKETBASE_ADMIN_EMAIL || 'sandra.pineda@softtek.com';
  const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD || 'Pocketbase123!';
  await pb.admins.authWithPassword(adminEmail, adminPassword);
  return pb;
}

// GET /api/dashboard/old-tickets - Get tickets open for more than 7 days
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

    if (user.role !== 'supervisor') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const pb = await getAdminPB();

    // Get all tickets using getList with page 1 and high perPage
    // No filter - we'll filter in JavaScript
    const ticketsResult = await pb.collection('tickets').getList(1, 100);
    const allTickets = ticketsResult.items;

    // Filter to only open tickets (not closed)
    const openTickets = allTickets.filter((ticket) => ticket.status !== 'cerrado');

    // Filter tickets older than 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const oldTickets = openTickets.filter((ticket) => {
      const created = new Date(ticket.created);
      return created < sevenDaysAgo;
    });

    return NextResponse.json({
      items: oldTickets.map((ticket) => ({
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        title: ticket.title,
        status: ticket.status,
        priority: ticket.priority,
        createdAt: ticket.created,
        assignedTo: ticket.assignedTo,
      })),
      totalItems: oldTickets.length,
    });
  } catch (error) {
    console.error('Error fetching old tickets:', error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: 'Error al obtener tickets antiguos', details: errorMessage },
      { status: 500 }
    );
  }
}
