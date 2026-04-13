import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

try {
  await pb.admins.authWithPassword('sandra.pineda@softtek.com', 'Pocketbase123!');
  
  console.log('=== VERIFICANDO TICKET REAL ===\n');
  
  // Get all tickets
  const tickets = await pb.collection('tickets').getList(1, 5);
  
  if (tickets.items.length > 0) {
    const ticket = tickets.items[0];
    console.log('Ticket fields:');
    Object.keys(ticket).forEach(key => {
      if (key !== 'expand') {
        console.log(`  ${key}: ${ticket[key]}`);
      }
    });
    
    console.log('\n=== PROBANDO DIFERENTES EXPANDS ===');
    
    // Test with correct field names
    const test1 = await pb.collection('tickets').getList(1, 1, {
      expand: 'department,client,assignedTo'
    });
    
    if (test1.items.length > 0) {
      const t = test1.items[0];
      console.log('\nExpand con "department,client,assignedTo":');
      console.log('  expand.department:', t.expand?.department);
      console.log('  expand.client:', t.expand?.client);
      console.log('  expand.assignedTo:', t.expand?.assignedTo);
    }
  } else {
    console.log('No hay tickets');
  }
  
} catch (err) {
  console.error('Error:', err.message);
}
