import PocketBase from 'pocketbase';

async function checkTicketsAPI() {
  try {
    const pbAdmin = new PocketBase('http://127.0.0.1:8090');
    await pbAdmin.admins.authWithPassword('sandra.pineda@softtek.com', 'Pocketbase123!');
    
    const collection = await pbAdmin.collections.getOne('tickets');
    console.log('=== Tickets API Rules ===');
    console.log('listRule:', collection.listRule);
    console.log('viewRule:', collection.viewRule);
    console.log('createRule:', collection.createRule);
    console.log('updateRule:', collection.updateRule);
    console.log('deleteRule:', collection.deleteRule);
  } catch (e: any) {
    console.error('Error:', e.message);
  }
}

checkTicketsAPI();
