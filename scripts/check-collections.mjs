import PocketBase from 'pocketbase';

const pbAdmin = new PocketBase('http://127.0.0.1:8090');

async function main() {
  await pbAdmin.admins.authWithPassword('sandra.pineda@softtek.com', 'Pocketbase123!');
  
  const collections = await pbAdmin.collections.getFullList();
  
  console.log('=== COLECCIONES EN POCKETBASE ===\n');
  
  for (const col of collections) {
    console.log(`📁 ${col.name} (${col.type})`);
    const fields = Array.isArray(col.fields) ? col.fields : JSON.parse(col.fields || '[]');
    fields.forEach(f => {
      const req = f.required ? ' [REQUIRED]' : '';
      console.log(`   - ${f.name} (${f.type})${req}`);
    });
    console.log('');
  }
}

main();