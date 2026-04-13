import PocketBase from 'pocketbase';

console.log('URL being used:', process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');

const pb = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');

async function check() {
  try {
    const users = await pb.collection('users').getList(1, 100);
    console.log('Total users:', users.totalItems);
  } catch (e) {
    console.error('Error:', e.message);
  }
}

check();