const PB_URL = 'http://127.0.0.1:8090';

fetch(`${PB_URL}/api/collections/_superusers/auth-with-password`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ identity: 'sandra.pineda@softtek.com', password: 'Pocketbase123!' }),
})
.then(r => r.json())
.then(auth => {
  const token = auth.token;
  console.log('✅ Authenticated');

  return fetch(`${PB_URL}/api/collections/comments/records?perPage=100&sort=created`, {
    headers: { 'Authorization': `Bearer ${token}` },
  })
  .then(r => r.json())
  .then(data => {
    const comments = data.items || [];
    console.log(`📝 Found ${comments.length} comments\n`);

    // Update comments sequentially
    let promises = Promise.resolve();
    comments.forEach(c => {
      promises = promises.then(() => {
        const updates = {};
        if (c.ticket) updates.ticketId = c.ticket;
        if (c.author) updates.authorId = c.author;
        updates.isInternal = c.esInterno !== undefined ? c.esInterno : false;

        return fetch(`${PB_URL}/api/collections/comments/records/${c.id}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updates),
        })
        .then(r => r.ok ? console.log(`  ✅ ${c.id}`) : r.text().then(t => console.error(`  ❌ ${c.id}:`, t)));
      });
    });

    return promises;
  })
  .then(() => {
    console.log('\n➖ Removing old fields...');
    return fetch(`${PB_URL}/api/collections/comments`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    .then(r => r.json())
    .then(col => {
      const newFields = col.fields.filter(f => !['ticket', 'author', 'esInterno'].includes(f.name));
      
      return fetch(`${PB_URL}/api/collections/comments`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fields: newFields }),
      })
      .then(r => r.ok ? console.log('  ✅ Old fields removed') : r.text().then(t => console.error('  ❌ Failed:', t)));
    });
  })
  .then(() => {
    console.log('\n✅ Making fields required...');
    return fetch(`${PB_URL}/api/collections/comments`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    .then(r => r.json())
    .then(col => {
      const finalFields = col.fields.map(f => {
        if (['ticketId', 'authorId', 'isInternal'].includes(f.name)) {
          return { ...f, required: true };
        }
        return f;
      });

      return fetch(`${PB_URL}/api/collections/comments`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fields: finalFields }),
      })
      .then(r => r.ok ? console.log('  ✅ Done') : r.text().then(t => console.error('  ❌ Failed:', t)));
    });
  })
  .then(() => {
    console.log('\n🔍 Verifying...');
    return fetch(`${PB_URL}/api/collections/comments/records?perPage=1`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    .then(r => r.json())
    .then(data => {
      const s = data.items[0];
      console.log(`  Total: ${data.totalItems}`);
      console.log(`  ticketId: ${s.ticketId}`);
      console.log(`  authorId: ${s.authorId}`);
      console.log(`  isInternal: ${s.isInternal}`);
      console.log('\n🎉 Migration complete!');
    });
  });
})
.catch(e => console.error('Error:', e.message));
