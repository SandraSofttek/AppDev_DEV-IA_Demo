import PocketBase from 'pocketbase';

async function addUserFields() {
  try {
    const pbAdmin = new PocketBase('http://127.0.0.1:8090');
    await pbAdmin.admins.authWithPassword('sandra.pineda@softtek.com', 'Pocketbase123!');
    
    const collection = await pbAdmin.collections.getOne('_pb_users_auth_');
    const currentFields = JSON.parse(collection.fields);
    
    const newFields = [
      ...currentFields,
      { "hidden": false, "id": "text_role", "max": 20, "min": 0, "name": "role", "pattern": "^(cliente|agente|supervisor)$", "presentable": false, "required": false, "system": false, "type": "text" },
      { "hidden": false, "id": "text_firstName", "max": 100, "min": 0, "name": "firstName", "pattern": "", "presentable": false, "required": false, "system": false, "type": "text" },
      { "hidden": false, "id": "text_lastName", "max": 100, "min": 0, "name": "lastName", "pattern": "", "presentable": false, "required": false, "system": false, "type": "text" },
      { "hidden": false, "id": "text_department", "max": 100, "min": 0, "name": "department", "pattern": "", "presentable": false, "required": false, "system": false, "type": "text" },
      { "hidden": false, "id": "text_departmentId", "max": 100, "min": 0, "name": "departmentId", "pattern": "", "presentable": false, "required": false, "system": false, "type": "text" },
      { "hidden": false, "id": "bool_active", "name": "active", "presentable": false, "required": false, "system": false, "type": "bool" }
    ];
    
    await pbAdmin.collections.update('_pb_users_auth_', { fields: JSON.stringify(newFields) });
    console.log('✓ Campos agregados a la colección users');
  } catch (e: any) {
    console.error('Error:', e.message);
  }
}

addUserFields();
