import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

async function main() {
  const adminEmail = 'sandra.pineda@softtek.com';
  const adminPassword = 'Pocketbase123!';
  
  try {
    await pb.admins.authWithPassword(adminEmail, adminPassword);
    console.log('Authenticated');
    
    // Create with just text fields first
    const result = await pb.send('/api/collections', {
      method: 'POST',
      body: {
        name: 'ticket_history',
        type: 'base',
        system: false,
        fields: [
          { name: 'ticket_id', type: 'text' },
          { name: 'field_changed', type: 'text' },
          { name: 'old_value', type: 'text' },
          { name: 'new_value', type: 'text' },
          { name: 'changed_by', type: 'text' },
        ],
      },
    });
    console.log('Created collection!');
    console.log(result);
    
    // Now update to add relations
    const ticketsColId = 'pbc_3306545694';
    const usersColId = '_pb_users_auth_';
    
    await pb.collections.update('ticket_history', {
      fields: [
        { name: 'ticket_id', type: 'relation', options: { collectionId: ticketsColId, maxSelect: 1 } },
        { name: 'field_changed', type: 'text' },
        { name: 'old_value', type: 'text' },
        { name: 'new_value', type: 'text' },
        { name: 'changed_by', type: 'relation', options: { collectionId: usersColId, maxSelect: 1 } },
      ],
    });
    console.log('Updated fields to relations!');

  } catch (e) {
    console.error('Error:', e.message);
    if (e.response) console.error('Response:', JSON.stringify(e.response, null, 2));
  }
}

main();
