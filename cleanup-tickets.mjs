import fetch from 'node-fetch';

const pbUrl = 'http://127.0.0.1:8090';
const adminEmail = 'sandra.pineda@softtek.com';
const adminPassword = 'Pocketbase123!';

async function main() {
  // Authenticate as admin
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

  // Delete all tickets
  let deleted = 0;
  for (const ticket of ticketsData.items) {
    const deleteRes = await fetch(`${pbUrl}/api/collections/tickets/records/${ticket.id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    
    if (deleteRes.ok || deleteRes.status === 204) {
      deleted++;
    } else {
      console.error(`Failed to delete ${ticket.id}:`, await deleteRes.text());
    }
  }

  console.log(`\nDeleted ${deleted} tickets successfully`);

  // Verify
  const verifyRes = await fetch(`${pbUrl}/api/collections/tickets/records`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  const verifyData = await verifyRes.json();
  console.log(`Remaining tickets: ${verifyData.totalItems}`);
}

main();
