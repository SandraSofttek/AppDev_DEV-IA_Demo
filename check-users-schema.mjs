import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

// Login as admin
try {
  await pb.admins.authWithPassword('sandra.pineda@softtek.com', 'Pocketbase123!');
  console.log('✅ Autenticado como admin\n');

  // Get all collections
  const collections = await pb.collections.getFullList();
  
  // Find users collection
  const usersCollection = collections.find(c => c.name === 'users');
  
  if (usersCollection) {
    console.log('=== COLECCIÓN USERS (Auth Collection) ===');
    console.log('ID:', usersCollection.id);
    console.log('Name:', usersCollection.name);
    console.log('Type:', usersCollection.type);
    console.log('\nSchema fields:');
    
    // Auth collections store schema differently
    const fullCollection = await pb.collections.getOne(usersCollection.id);
    console.log('Full collection:', JSON.stringify(fullCollection, null, 2));
  } else {
    console.log('❌ No se encontró la colección users');
  }

  // Check tickets collection
  const ticketsCollection = collections.find(c => c.name === 'tickets');
  if (ticketsCollection) {
    const fullTickets = await pb.collections.getOne(ticketsCollection.id);
    console.log('\n=== COLECCIÓN TICKETS ===');
    console.log('ID:', ticketsCollection.id);
    console.log('Name:', ticketsCollection.name);
    console.log('\nSchema fields:');
    fullTickets.fields.forEach(field => {
      if (field.type === 'relation') {
        console.log(`  - ${field.name} (${field.type}) -> collectionId: ${field.collectionId}`);
      } else {
        console.log(`  - ${field.name} (${field.type})`);
      }
    });
  }

  // Test expand with a ticket
  console.log('\n=== PROBANDO EXPAND ===');
  try {
    const tickets = await pb.collection('tickets').getList(1, 1, {
      expand: 'departmentId,createdBy,assignedTo'
    });
    
    if (tickets.items.length > 0) {
      const ticket = tickets.items[0];
      console.log('Ticket:', ticket.title);
      console.log('departmentId:', ticket.departmentId);
      console.log('createdBy:', ticket.createdBy);
      console.log('assignedTo:', ticket.assignedTo);
      console.log('\nExpand results:');
      console.log('  expand.departmentId:', ticket.expand?.departmentId);
      console.log('  expand.createdBy:', ticket.expand?.createdBy);
      console.log('  expand.assignedTo:', ticket.expand?.assignedTo);
    } else {
      console.log('No hay tickets para probar');
    }
  } catch (err) {
    console.error('Error probando expand:', err.message);
  }

  // Get a user to see actual fields
  console.log('\n=== USUARIO DE EJEMPLO ===');
  try {
    const users = await pb.collection('users').getList(1, 1);
    if (users.items.length > 0) {
      const user = users.items[0];
      console.log('User fields:');
      Object.keys(user).forEach(key => {
        console.log(`  ${key}: ${user[key]}`);
      });
    }
  } catch (err) {
    console.error('Error getting user:', err.message);
  }

} catch (err) {
  console.error('Error:', err.message);
}
