import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

async function verify() {
  try {
    const users = await pb.collection('users').getList(1, 10);
    console.log('=== Users in PocketBase ===');
    console.log('Total:', users.totalItems);
    users.items.forEach(u => {
      console.log(`- ${u.email} | username: ${u.username} | role: ${u.role} | firstName: ${u.firstName}`);
    });

    const departments = await pb.collection('departments').getList(1, 10);
    console.log('\n=== Departments ===');
    departments.items.forEach(d => {
      console.log(`- ${d.name} (active: ${d.active})`);
    });

    const tickets = await pb.collection('tickets').getList(1, 10);
    console.log('\n=== Tickets ===');
    console.log('Total:', tickets.totalItems);
  } catch (e) {
    console.error('Error:', e.message);
  }
}

verify();