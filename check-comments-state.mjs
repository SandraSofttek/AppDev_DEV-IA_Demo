const PB_URL = 'http://127.0.0.1:8090';

(async () => {
  // Auth
  const authRes = await fetch(`${PB_URL}/api/collections/_superusers/auth-with-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity: 'sandra.pineda@softtek.com', password: 'Pocketbase123!' }),
  });
  const auth = await authRes.json();
  const token = auth.token;

  // Get collection
  const getRes = await fetch(`${PB_URL}/api/collections/comments`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  const collection = await getRes.json();
  
  console.log('Current fields:');
  collection.fields.forEach(f => {
    if (['ticketId', 'authorId', 'isInternal', 'ticket', 'author', 'esInterno', 'content'].includes(f.name)) {
      console.log(`  ${f.name}: type=${f.type}, required=${f.required}`);
    }
  });

  // Fetch comments
  const commentsRes = await fetch(`${PB_URL}/api/collections/comments/records?perPage=2`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  console.log('\nFetch status:', commentsRes.status);
  
  if (commentsRes.ok) {
    const data = await commentsRes.json();
    console.log(`Total: ${data.totalItems}`);
    data.items.forEach((c, i) => {
      console.log(`\nComment ${i + 1}:`);
      console.log(`  ticket: "${c.ticket}" | ticketId: "${c.ticketId}"`);
      console.log(`  author: "${c.author}" | authorId: "${c.authorId}"`);
      console.log(`  esInterno: ${c.esInterno} | isInternal: ${c.isInternal}`);
    });
  } else {
    console.error(await commentsRes.text());
  }
})();
