import { NextResponse } from 'next/server';
import { pb } from '@/lib/pocketbase';

export async function GET() {
  try {
    const departments = await pb.collection('departments').getList(1, 50, {
      filter: 'active = true',
      sort: 'name',
    });

    return NextResponse.json({
      items: departments.items.map(dept => ({
        id: dept.id,
        name: dept.name,
        description: dept.description,
        contactEmail: dept.contactEmail,
      })),
      totalItems: departments.totalItems,
      totalPages: departments.totalPages,
      page: departments.page,
      perPage: departments.perPage,
    });
  } catch (error) {
    console.error('Error fetching departments:', error);
    return NextResponse.json(
      { error: 'Error al obtener departamentos' },
      { status: 500 }
    );
  }
}
