import PocketBase from 'pocketbase';

async function fixActiveField() {
  try {
    const pbAdmin = new PocketBase('http://127.0.0.1:8090');
    await pbAdmin.admins.authWithPassword('sandra.pineda@softtek.com', 'Pocketbase123!');
    
    const collection = await pbAdmin.collections.getOne('departments');
    const currentFields = collection.fields;
    
    const newFields = currentFields.map((field: any) => {
      if (field.name === 'active') {
        return { ...field, required: false };
      }
      return field;
    });
    
    await pbAdmin.collections.update('departments', { fields: newFields });
    console.log('✓ Campo active hecho no requerido');
  } catch (e: any) {
    console.error('Error:', e.message);
  }
}

fixActiveField();
