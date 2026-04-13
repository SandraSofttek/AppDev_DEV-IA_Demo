import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

async function listUsers() {
  try {
    const users = await pb.collection('users').getList(1, 100);
    console.log('Total users:', users.totalItems);
    users.items.forEach(u => {
      console.log(`- ${u.id}: ${u.email} (${u.username}) - role: ${u.role}`);
    });
  } catch (e) {
    console.error('Error:', e);
  }
}

listUsers();
