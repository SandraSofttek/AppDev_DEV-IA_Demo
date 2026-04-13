import Database from 'better-sqlite3';

const db = new Database('C:/Users/sandra.pineda/OneDrive - Softtek/Documents/pocketbase/pb_data/data.db', { readonly: true });

console.log('=== Users ===');
const users = db.prepare("SELECT id, email, role, firstName, lastName FROM users").all();
console.log('Count:', users.length);
users.forEach(u => console.log(`- ${u.email} | ${u.role} | ${u.firstName} ${u.lastName}`));

console.log('\n=== Departments ===');
const depts = db.prepare("SELECT id, name FROM departments").all();
console.log('Count:', depts.length);
depts.forEach(d => console.log(`- ${d.name}`));

db.close();