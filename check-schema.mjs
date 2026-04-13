import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

async function check() {
  try {
    // Try to auth as admin
    await pb.admins.authWithPassword('admin@example.com', 'admin123456');
    console.log('Admin authenticated');
    
    // List collections
    const collections = await pb.collections.getFullList();
    console.log('Collections:', collections.map(c => c.name));
    
    // Check users collection schema
    const usersCollection = collections.find(c => c.name === 'users');
    if (usersCollection) {
      console.log('Users schema:', JSON.stringify(usersCollection.schema, null, 2));
    }
  } catch (e) {
    console.error('Error:', e.message);
  }
}

check();
