const PB_URL = 'http://127.0.0.1:8090';

fetch(`${PB_URL}/api/collections/_superusers/auth-with-password`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ identity: 'sandra.pineda@softtek.com', password: 'Pocketbase123!' }),
})
.then(r => r.json())
.then(auth => {
  const token = auth.token;
  console.log('✅ Authenticated\n');

  // Step 1: Get all broken comments
  return fetch(`${PB_URL}/api/collections/comments/records?perPage=100`, {
    headers: { 'Authorization': `Bearer ${token}` },
  })
  .then(r => r.json())
  .then(data => {
    const brokenComments = data.items || [];
    console.log(`🗑️  Found ${brokenComments.length} broken comments to delete\n`);

    // Delete all broken comments
    let deletePromise = Promise.resolve();
    brokenComments.forEach(c => {
      deletePromise = deletePromise.then(() => {
        return fetch(`${PB_URL}/api/collections/comments/records/${c.id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` },
        })
        .then(r => r.ok ? console.log(`  ✅ Deleted ${c.id}`) : console.error(`  ❌ Failed ${c.id}`));
      });
    });

    return deletePromise.then(() => token);
  });
})
.then(token => {
  // Step 2: Get tickets and users
  console.log('\n📋 Fetching tickets and users...\n');
  
  return Promise.all([
    fetch(`${PB_URL}/api/collections/tickets/records?perPage=50`, {
      headers: { 'Authorization': `Bearer ${token}` },
    }).then(r => r.json()),
    fetch(`${PB_URL}/api/collections/users/records?perPage=50`, {
      headers: { 'Authorization': `Bearer ${token}` },
    }).then(r => r.json()),
  ])
  .then(([ticketsData, usersData]) => {
    const tickets = ticketsData.items || [];
    const users = usersData.items || [];
    console.log(`  Tickets: ${tickets.length}`);
    console.log(`  Users: ${users.length}\n`);

    if (tickets.length === 0 || users.length === 0) {
      throw new Error('Need at least 1 ticket and 1 user to create sample comments');
    }

    // Step 3: Create sample comments
    console.log('📝 Creating sample comments...\n');
    
    const sampleComments = [
      { ticketIdx: 0, userIdx: 0, content: 'Este es un comentario del cliente sobre el ticket.', isInternal: false },
      { ticketIdx: 0, userIdx: 0, content: 'He revisado el problema y estoy trabajando en una solución.', isInternal: false },
      { ticketIdx: 0, userIdx: 0, content: 'NOTA INTERNA: El problema parece estar relacionado con la configuración del servidor.', isInternal: true },
      { ticketIdx: Math.min(1, tickets.length - 1), userIdx: Math.min(1, users.length - 1), content: 'El problema ha sido resuelto. Por favor verifica de tu lado.', isInternal: false },
      { ticketIdx: Math.min(2, tickets.length - 1), userIdx: Math.min(0, users.length - 1), content: 'Necesito más información para poder ayudarte. ¿Podrías proporcionar logs?', isInternal: false },
    ];

    let createPromise = Promise.resolve();
    sampleComments.forEach((sc, idx) => {
      createPromise = createPromise.then(() => {
        const ticket = tickets[sc.ticketIdx];
        const user = users[sc.userIdx];
        
        return fetch(`${PB_URL}/api/collections/comments/records`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ticketId: ticket.id,
            authorId: user.id,
            content: sc.content,
            // Don't send isInternal when false - let defaultValue handle it
            ...(sc.isInternal === true ? { isInternal: true } : {}),
          }),
        })
        .then(r => r.json())
        .then(data => {
          if (data.id) {
            console.log(`  ✅ Comment ${idx + 1}: ticket=${ticket.ticketNumber || ticket.id.substring(0, 8)}, author=${user.email || user.name}, internal=${sc.isInternal}`);
          } else {
            console.error(`  ❌ Failed to create comment ${idx + 1}:`, JSON.stringify(data));
          }
        });
      });
    });

    return createPromise.then(() => token);
  });
})
.then(token => {
  // Step 4: Verify
  console.log('\n🔍 Verification...\n');
  return fetch(`${PB_URL}/api/collections/comments/records?perPage=10`, {
    headers: { 'Authorization': `Bearer ${token}` },
  })
  .then(r => r.json())
  .then(data => {
    console.log(`  Total comments: ${data.totalItems}`);
    data.items.forEach((c, i) => {
      console.log(`  ${i + 1}. ticketId: ${c.ticketId?.substring(0, 8)}, authorId: ${c.authorId?.substring(0, 8)}, isInternal: ${c.isInternal}`);
      console.log(`     content: ${c.content.substring(0, 60)}...`);
    });
    console.log('\n🎉 Migration complete! Comments recreated successfully.');
  });
})
.catch(e => console.error('\n💥 Error:', e.message));
