import PocketBase from 'pocketbase';

const pb = new PocketBase('http://localhost:8090');

async function check() {
  try {
    const users = await pb.collection('users').getList(1, 100);
    console.log('Total users (localhost):', users.totalItems);
    users.items.forEach(u => {
      console.log(`- ${u.id}: ${u.email} (${u.username})`);
    });
  } catch (e) {
    console.error('Error with localhost:', e.message);
  }
}

check();