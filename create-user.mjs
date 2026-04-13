import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

async function createUser() {
  try {
    const user = await pb.collection('users').create({
      email: 'testmanual@test.com',
      username: 'TestUserManual',
      firstName: 'Usuario',
      lastName: 'Prueba',
      password: 'Test1234!',
      passwordConfirm: 'Test1234!',
      role: 'cliente',
      active: true,
    });
    console.log('User created:', JSON.stringify(user, null, 2));
  } catch (e) {
    console.error('Error:', JSON.stringify(e.response?.data || e.message, null, 2));
  }
}

createUser();
