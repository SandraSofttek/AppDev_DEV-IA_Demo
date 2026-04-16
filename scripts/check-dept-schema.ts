import PocketBase from 'pocketbase';

async function checkSchema() {
  try {
    const pbAdmin = new PocketBase('http://127.0.0.1:8090');
    await pbAdmin.admins.authWithPassword('sandra.pineda@softtek.com', 'Pocketbase123!');
    
    const collection = await pbAdmin.collections.getOne('departments');
    console.log('=== Collection Schema ===');
    console.log(JSON.stringify(collection, null, 2));
  } catch (e: any) {
    console.error('Error:', e.message);
  }
}

checkSchema();
