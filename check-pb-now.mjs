import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

async function check() {
  const users = await pb.collection('users').getList(1, 20);
  console.log('Total users:', users.totalItems);
  users.items.forEach(u => {
    console.log(`- ${u.email} | username: ${u.username} | role: ${u.role}`);
  });
  
  const depts = await pb.collection('departments').getList(1, 10);
  console.log('\nDepartments:', depts.totalItems);
  depts.items.forEach(d => console.log(`- ${d.name}`));
}

check().catch(console.error);