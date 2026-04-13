import fetch from 'node-fetch';

const pbUrl = 'http://127.0.0.1:8090';
const adminEmail = 'sandra.pineda@softtek.com';
const adminPassword = 'Pocketbase123!';

async function main() {
  // Authenticate
  const authRes = await fetch(`${pbUrl}/api/collections/_superusers/auth-with-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity: adminEmail, password: adminPassword }),
  });
  const authData = await authRes.json();
  const token = authData.token;

  // Get all tickets
  const ticketsRes = await fetch(`${pbUrl}/api/collections/tickets/records?perPage=100`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  const ticketsData = await ticketsRes.json();
  console.log(`Found ${ticketsData.totalItems} tickets`);

  // Update each ticket: copy client -> createdBy
  let updated = 0;
  for (const ticket of ticketsData.items) {
    if (ticket.client && !ticket.createdBy) {
      const updateRes = await fetch(`${pbUrl}/api/collections/tickets/records/${ticket.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ createdBy: ticket.client }),
      });
      
      if (updateRes.ok) {
        updated++;
        console.log(`Updated: ${ticket.ticketNumber} (${ticket.id})`);
      } else {
        console.error(`Failed: ${ticket.ticketNumber}`, await updateRes.text());
      }
    } else {
      console.log(`Skipped: ${ticket.ticketNumber} (client: ${ticket.client}, createdBy: ${ticket.createdBy})`);
    }
  }

  console.log(`\nMigration complete. Updated ${updated} tickets.`);
}

main();
