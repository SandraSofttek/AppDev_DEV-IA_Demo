import Database from 'better-sqlite3';

const db = new Database('./pb_data/data.db', { readonly: true });

console.log('=== Checking data.db ===');
const users = db.prepare("SELECT id, email, username, role FROM users LIMIT 10").all();
console.log('Users:', users);

const depts = db.prepare("SELECT id, name FROM departments").all();
console.log('Departments:', depts);

db.close();