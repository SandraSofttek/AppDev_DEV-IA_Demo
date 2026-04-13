import PocketBase from 'pocketbase';

const pbAdmin = new PocketBase('http://127.0.0.1:8090');

async function main() {
  try {
    await pbAdmin.admins.authWithPassword('sandra.pineda@softtek.com', 'Pocketbase123!');
    console.log('✓ Logged in');
    
    const collection = await pbAdmin.collections.getOne('_pb_users_auth_');
    console.log('Collection keys:', Object.keys(collection));
    console.log('fields type:', typeof collection.fields);
    console.log('fields value:', collection.fields);
  } catch (e) {
    console.error('Error:', e.message);
  }
}

main();