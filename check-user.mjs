import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

async function checkUser() {
  try {
    const users = await pb.collection('users').getList(1, 50, {
      filter: 'email = "testmanual@test.com"'
    });
    console.log('Users found:', JSON.stringify(users, null, 2));
  } catch (e) {
    console.error('Error:', e);
  }
}

checkUser();
