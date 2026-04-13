import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

async function resetTickets() {
  try {
    await pb.collection('users').authWithPassword('cliente@test.com', 'Test1234!');
    console.log('✓ Authenticated as cliente');
  } catch (e) {
    console.error('Error authenticating:', e);
    return;
  }

  console.log('\n--- Deleting all tickets ---');
  const allTickets = await pb.collection('tickets').getFullList();
  console.log(`Found ${allTickets.length} tickets to delete`);
  
  for (const ticket of allTickets) {
    await pb.collection('tickets').delete(ticket.id);
    console.log(`  Deleted: ${ticket.ticketNumber}`);
  }

  console.log('\n--- Creating 5 test tickets ---');

  const users = await pb.collection('users').getFullList();
  console.log('Users found:', users.length);
  const cliente = users.find(u => u.username === 'cliente');
  console.log('  cliente:', cliente ? `${cliente.firstName} ${cliente.lastName} (${cliente.id})` : 'not found');

  const departments = await pb.collection('departments').getFullList();
  console.log('Departments found:', departments.length);
  for (const d of departments) {
    console.log(`  - ${d.name} (${d.id})`);
  }
  const dept = departments[0];
  console.log(`Using department: ${dept?.name || 'none found'}`);

  // Get current max ticket number
  const existingTickets = await pb.collection('tickets').getFullList();
  let nextNum = 1;
  for (const t of existingTickets) {
    const match = t.ticketNumber?.match(/TKT-\d+-(\d+)/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num >= nextNum) nextNum = num + 1;
    }
  }

  if (!cliente || !dept) {
    console.error('Missing cliente or department');
    return;
  }

  const year = new Date().getFullYear();
  const testTickets = [
    {
      title: 'Mi computadora no enciende',
      description: 'Al presionar el botón de power, la computadora no responde.',
      category: 'hardware',
      priority: 'alta',
      status: 'nuevo',
      department: dept.id,
      client: cliente.id,
      ticketNumber: `TKT-${year}-${String(nextNum++).padStart(5, '0')}`,
    },
    {
      title: 'No puedo instalar software',
      description: 'Necesito instalar un programa de diseño pero me da error de permisos.',
      category: 'software',
      priority: 'media',
      status: 'nuevo',
      department: dept.id,
      client: cliente.id,
      ticketNumber: `TKT-${year}-${String(nextNum++).padStart(5, '0')}`,
    },
    {
      title: 'Conexión WiFi lenta',
      description: 'La conexión a internet está muy lenta en mi oficina.',
      category: 'software',  // Only hardware and software are valid in schema
      priority: 'baja',
      status: 'en_proceso',
      department: dept.id,
      client: cliente.id,
      ticketNumber: `TKT-${year}-${String(nextNum++).padStart(5, '0')}`,
    },
    {
      title: 'Error al abrir documentos',
      description: 'Los archivos de Word no se abren correctamente.',
      category: 'software',
      priority: 'media',
      status: 'nuevo',
      department: dept.id,
      client: cliente.id,
      ticketNumber: `TKT-${year}-${String(nextNum++).padStart(5, '0')}`,
    },
    {
      title: 'Problema con impresora',
      description: 'La impresora en red no responde y no puedo imprimir.',
      category: 'hardware',
      priority: 'alta',
      status: 'nuevo',
      department: dept.id,
      client: cliente.id,
      ticketNumber: `TKT-${year}-${String(nextNum++).padStart(5, '0')}`,
    },
  ];

  for (const ticketData of testTickets) {
    try {
      const ticket = await pb.collection('tickets').create(ticketData);
      console.log(`  Created: ${ticket.ticketNumber} - ${ticket.title}`);
    } catch (e: any) {
      console.error(`  Error creating ticket:`, e.message || e);
      console.error(`  Details:`, JSON.stringify(e.data, null, 2));
    }
  }

  console.log('\n✓ Done! 5 test tickets created.');
}

resetTickets();