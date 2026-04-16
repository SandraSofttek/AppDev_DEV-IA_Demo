import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

async function main() {
  const email = 'sandra.pineda@softtek.com';
  const password = 'Pocketbase123!';

  await pb.collection('_superusers').authWithPassword(email, password);
  console.log('Authenticated as superuser');

  const tickets = await pb.collection('tickets').getFullList({
    sort: '-created',
  });

  console.log(`Found ${tickets.length} tickets`);

  for (const ticket of tickets) {
    const currentCreated = ticket.created || '';
    const currentUpdated = ticket.updated || '';

    if (!currentCreated || !currentUpdated) {
      const updateData = {};
      
      if (!currentCreated) {
        updateData.created = ticket.createdAt || new Date().toISOString();
      }
      if (!currentUpdated) {
        updateData.updated = ticket.updatedAt || new Date().toISOString();
      }

      try {
        await pb.collection('tickets').update(ticket.id, updateData);
        console.log(`Updated ticket ${ticket.ticketNumber}: created=${updateData.created || 'unchanged'}, updated=${updateData.updated || 'unchanged'}`);
      } catch (e) {
        console.error(`Error updating ticket ${ticket.id}:`, e.message);
      }
    } else {
      console.log(`Ticket ${ticket.ticketNumber} already has dates`);
    }
  }

  console.log('Done!');
}

main().catch(console.error);
