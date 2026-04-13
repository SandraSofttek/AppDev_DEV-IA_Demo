import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

async function main() {
  await pb.admins.authWithPassword('sandra.pineda@softtek.com', 'Pocketbase123!');
  
  // Test creating a history record as admin
  try {
    const result = await pb.collection('ticket_history').create({
      ticket_id: 'test-ticket-id',
      changed_by: 'test-user-id',
      field_changed: 'priority',
      old_value: 'baja',
      new_value: 'alta',
    });
    console.log('Created:', result);
  } catch (e) {
    console.error('Error:', e.message);
    console.error('Data:', e.data);
  }
}

main();
