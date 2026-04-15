import { NextResponse } from 'next/server';
import PocketBase from 'pocketbase';
import { verifyToken } from '@/lib/auth';
import type { NextRequest } from 'next/server';

async function getAdminPB() {
  const pb = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');
  const adminEmail = process.env.POCKETBASE_ADMIN_EMAIL || 'sandra.pineda@softtek.com';
  const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD || 'Pocketbase123!';
  await pb.admins.authWithPassword(adminEmail, adminPassword);
  return pb;
}

// PUT /api/departments/:id - Update department
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

    // Only supervisors can update departments
    if (user.role !== 'supervisor') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const pb = await getAdminPB();

    // Check if department exists
    try {
      await pb.collection('departments').getOne(id);
    } catch {
      return NextResponse.json(
        { error: 'Departamento no encontrado' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { name, description, contactEmail, active } = body;

    // Validate name if provided
    if (name !== undefined) {
      if (name.trim().length === 0) {
        return NextResponse.json(
          { error: 'El nombre es requerido' },
          { status: 400 }
        );
      }
      if (name.length > 100) {
        return NextResponse.json(
          { error: 'El nombre no puede exceder 100 caracteres' },
          { status: 400 }
        );
      }
    }

    // Validate email format if provided
    if (contactEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(contactEmail)) {
        return NextResponse.json(
          { error: 'El correo electrónico no es válido' },
          { status: 400 }
        );
      }
    }

    // Build update data
    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description?.trim() || '';
    if (contactEmail !== undefined) updateData.contactEmail = contactEmail;
    if (active !== undefined) updateData.active = active;

    // Update department
    const department = await pb.collection('departments').update(id, updateData);

    return NextResponse.json(department);
  } catch (error) {
    console.error('Error updating department:', error);
    return NextResponse.json(
      { error: 'Error al actualizar departamento' },
      { status: 500 }
    );
  }
}

// DELETE /api/departments/:id - Soft delete (deactivate) department
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

    // Only supervisors can delete (deactivate) departments
    if (user.role !== 'supervisor') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const pb = await getAdminPB();

    // Check if department exists
    let department;
    try {
      department = await pb.collection('departments').getOne(id);
    } catch {
      return NextResponse.json(
        { error: 'Departamento no encontrado' },
        { status: 404 }
      );
    }

    // If trying to deactivate, check for open tickets
    if (department.active) {
      // Check for open tickets in this department
      const openTickets = await pb.collection('tickets').getList(1, 1, {
        filter: `department="${id}" && status != "cerrado"`,
      });

      if (openTickets.totalItems > 0) {
        return NextResponse.json(
          { error: `No se puede desactivar el departamento porque tiene ${openTickets.totalItems} ticket(s) abierto(s)` },
          { status: 400 }
        );
      }
    }

    // Soft delete - set active to false
    try {
      const updated = await pb.collection('departments').update(id, { active: false });
      return NextResponse.json(updated);
    } catch (updateError) {
      console.error('Error updating department:', updateError);
      return NextResponse.json(
        { error: 'Error al actualizar departamento', details: String(updateError) },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error deleting department:', error);
    return NextResponse.json(
      { error: 'Error al eliminar departamento' },
      { status: 500 }
    );
  }
}