/**
 * Fix comments collection schema
 * 
 * Copy data from old fields (ticket, author, esInterno) 
 * to new fields (ticketId, authorId, isInternal)
 * Then remove old fields.
 */

const PB_URL = 'http://127.0.0.1:8090';

async function auth() {
  const res = await fetch(`${PB_URL}/api/collections/_superusers/auth-with-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity: 'sandra.pineda@softtek.com', password: 'Pocketbase123!' }),
  });
  if (!res.ok) throw new Error(`Auth failed: ${await res.text()}`);
  const data = await res.json();
  return data.token;
}

async function run() {
  console.log('🔐 Authenticating...');
  const token = await auth();
  console.log('✅ Authenticated\n');

  // Step 1: Fetch all comments
  console.log('📝 Fetching comments...');
  
  // Add small delay to ensure auth is fully established
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const commentsRes = await fetch(`${PB_URL}/api/collections/comments/records?perPage=100&sort=created`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  
  if (!commentsRes.ok) throw new Error(`Fetch failed: ${await commentsRes.text()}`);
  
  const commentsData = await commentsRes.json();
  const allComments = commentsData.items || [];
  console.log(`  Found ${allComments.length} comments\n`);

  // Step 2: Update each comment
  console.log('🔄 Copying data to new fields...');
  let updatedCount = 0;

  for (const comment of allComments) {
    const updates = {};
    if (comment.ticket) updates.ticketId = comment.ticket;
    if (comment.author) updates.authorId = comment.author;
    updates.isInternal = comment.esInterno !== undefined ? comment.esInterno : false;

    const updateRes = await fetch(`${PB_URL}/api/collections/comments/records/${comment.id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updates),
    });

    if (updateRes.ok) {
      updatedCount++;
      console.log(`  ✅ ${comment.id}`);
    } else {
      console.error(`  ❌ ${comment.id}:`, await updateRes.text());
    }
  }

  console.log(`\n  Updated ${updatedCount}/${allComments.length}\n`);

  // Step 3: Get collection and remove old fields
  console.log('➖ Removing old fields...');
  const getRes = await fetch(`${PB_URL}/api/collections/comments`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  const collection = await getRes.json();
  
  const oldFields = ['ticket', 'author', 'esInterno'];
  const newFields = collection.fields.filter(f => !oldFields.includes(f.name));
  
  const updateRes = await fetch(`${PB_URL}/api/collections/comments`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields: newFields }),
  });

  if (updateRes.ok) {
    console.log(`  ✅ Removed: ${oldFields.join(', ')}\n`);
  } else {
    console.error(`  ❌ Failed:`, await updateRes.text());
    console.log('  ⚠️  You may need to remove old fields manually via PocketBase UI\n');
  }

  // Step 4: Make new fields required
  console.log('✅ Making new fields required...');
  const getRes2 = await fetch(`${PB_URL}/api/collections/comments`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  const collection2 = await getRes2.json();
  
  const finalFields = collection2.fields.map(f => {
    if (f.name === 'ticketId' || f.name === 'authorId' || f.name === 'isInternal') {
      return { ...f, required: true };
    }
    return f;
  });

  const updateRes2 = await fetch(`${PB_URL}/api/collections/comments`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields: finalFields }),
  });

  if (updateRes2.ok) {
    console.log('  ✅ Done\n');
  } else {
    console.error('  ⚠️  Failed:', await updateRes2.text());
  }

  // Final verification
  console.log('🔍 Verification...');
  const verifyRes = await fetch(`${PB_URL}/api/collections/comments/records?perPage=1`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  
  if (verifyRes.ok) {
    const data = await verifyRes.json();
    const sample = data.items[0];
    console.log(`  Total comments: ${data.totalItems}`);
    console.log(`  Sample: ticketId=${sample.ticketId}, authorId=${sample.authorId}, isInternal=${sample.isInternal}`);
    console.log('\n🎉 Schema migration completed!');
  } else {
    console.error('  Query failed:', await verifyRes.text());
  }
}

run().catch(e => {
  console.error('Error:', e.message);
  process.exit(1);
});
