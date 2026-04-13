import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

async function main() {
  try {
    // Authenticate as admin
    const admin = await pb.admins.authWithPassword('admin@example.com', 'admin123456');
    console.log('✓ Logged in as:', admin.admin.email);

    // Get users collection
    const usersCollection = await pb.collections.getOne('_pb_users_auth_');
    const fields = JSON.parse(usersCollection.fields);
    
    console.log('\n=== Current fields in users collection ===');
    fields.forEach(f => console.log(`  - ${f.name} (${f.type})`));
    
    // Check if role, department, active exist
    const fieldNames = fields.map(f => f.name);
    console.log('\n=== Checking required fields ===');
    console.log('  role:', fieldNames.includes('role') ? 'EXISTS' : 'MISSING');
    console.log('  department:', fieldNames.includes('department') ? 'EXISTS' : 'MISSING');
    console.log('  departmentId:', fieldNames.includes('departmentId') ? 'EXISTS' : 'MISSING');
    console.log('  active:', fieldNames.includes('active') ? 'EXISTS' : 'MISSING');

  } catch (e) {
    console.log('Error:', e.message);
  }
}

main();