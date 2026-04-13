import Database from 'better-sqlite3';

const db = new Database('./pb_data/data.db', { readonly: true });

console.log('=== Schema of users table ===');
const schema = db.prepare("PRAGMA table_info(users)").all();
console.log(schema.map(c => c.name));

console.log('\n=== All data in users ===');
const users = db.prepare("SELECT * FROM users LIMIT 5").all();
console.log(users);

db.close();