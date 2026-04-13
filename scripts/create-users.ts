import PocketBase from 'pocketbase';

const pb = new PocketBase('http://127.0.0.1:8090');

async function createUsers() {
  const password = 'Test1234!';
  
  try {
    // Create cliente user
    const cliente = await pb.collection('users').create({
      email: 'cliente@test.com',
      username: 'cliente',
      firstName: 'Usuario',
      lastName: 'Cliente',
      password: password,
      passwordConfirm: password,
      role: 'cliente',
      active: true,
    });
    console.log('✓ Cliente created:', cliente.username);
  } catch (e: any) {
    if (e.message?.includes('already exists')) {
      console.log('✓ Cliente user already exists');
    } else {
      console.error('Error creating cliente:', e.message);
    }
  }

  try {
    // Create agente user
    const agente = await pb.collection('users').create({
      email: 'agente@test.com',
      username: 'agente',
      firstName: 'Usuario',
      lastName: 'Agente',
      password: password,
      passwordConfirm: password,
      role: 'agente',
      department: 'Soporte Técnico',
      active: true,
    });
    console.log('✓ Agente created:', agente.username);
  } catch (e: any) {
    if (e.message?.includes('already exists')) {
      console.log('✓ Agente user already exists');
    } else {
      console.error('Error creating agente:', e.message);
    }
  }

  try {
    // Create supervisor user
    const supervisor = await pb.collection('users').create({
      email: 'supervisor@test.com',
      username: 'supervisor',
      firstName: 'Usuario',
      lastName: 'Supervisor',
      password: password,
      passwordConfirm: password,
      role: 'supervisor',
      department: 'Soporte Técnico',
      active: true,
    });
    console.log('✓ Supervisor created:', supervisor.username);
  } catch (e: any) {
    if (e.message?.includes('already exists')) {
      console.log('✓ Supervisor user already exists');
    } else {
      console.error('Error creating supervisor:', e.message);
    }
  }

  console.log('\n--- Credenciales ---');
  console.log('Cliente: cliente@test.com / Test1234!');
  console.log('Agente: agente@test.com / Test1234!');
  console.log('Supervisor: supervisor@test.com / Test1234!');
}

createUsers();
