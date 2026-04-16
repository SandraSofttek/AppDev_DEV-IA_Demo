import PocketBase from 'pocketbase';

async function checkTicketsSchema() {
  try {
    const pbAdmin = new PocketBase('http://127.0.0.1:8090');
    await pbAdmin.admins.authWithPassword('sandra.pineda@softtek.com', 'Pocketbase123!');
    
    const collection = await pbAdmin.collections.getOne('tickets');
    console.log('=== Tickets Collection ===');
    console.log('Fields:', JSON.stringify(collection.fields, null, 2));
  } catch (e: any) {
    console.error('Error:', e.message);
  }
}

checkTicketsSchema();
