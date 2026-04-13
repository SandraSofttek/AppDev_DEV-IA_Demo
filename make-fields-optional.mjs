const PB_URL = 'http://127.0.0.1:8090';
const ADMIN_EMAIL = 'sandra.pineda@softtek.com';
const ADMIN_PASSWORD = 'Pocketbase123!';

async function getAdminToken() {
  const res = await fetch(`${PB_URL}/api/collections/_superusers/auth-with-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  if (!res.ok) throw new Error(`Auth failed: ${await res.text()}`);
  const data = await res.json();
  return data.token;
}

(async () => {
  try {
    const token = await getAdminToken();
    console.log('✅ Authenticated');

    // Get collection
    const getRes = await fetch(`${PB_URL}/api/collections/comments`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const collection = await getRes.json();
    console.log('📋 Collection:', collection.name);

    // Update fields: make ticketId and authorId NOT required temporarily
    const updatedFields = collection.fields.map(f => {
      if (f.name === 'ticketId' || f.name === 'authorId') {
        return { ...f, required: false };
      }
      return f;
    });

    const updateRes = await fetch(`${PB_URL}/api/collections/comments`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields: updatedFields }),
    });

    if (updateRes.ok) {
      console.log('✅ Updated fields to optional');
    } else {
      console.error('❌ Failed:', await updateRes.text());
    }

    // Verify
    const verifyRes = await fetch(`${PB_URL}/api/collections/comments`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const verified = await verifyRes.json();
    console.log('\n📊 Fields:');
    verified.fields.forEach(f => {
      if (['ticketId', 'authorId', 'isInternal', 'ticket', 'author', 'esInterno'].includes(f.name)) {
        console.log(`  ${f.name}: required=${f.required}`);
      }
    });

    // Try fetching comments now
    const commentsRes = await fetch(`${PB_URL}/api/collections/comments/records?perPage=3`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    console.log('\n📝 Comments fetch status:', commentsRes.status);
    if (commentsRes.ok) {
      const data = await commentsRes.json();
      console.log(`Found ${data.totalItems} comments`);
      if (data.items.length > 0) {
        console.log('Sample:', JSON.stringify(data.items[0], null, 2));
      }
    } else {
      console.error(await commentsRes.text());
    }

  } catch (e) {
    console.error('Error:', e.message);
  }
})();
