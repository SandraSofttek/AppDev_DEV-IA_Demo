import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'pb_data', 'data.db');

const db = new Database(dbPath, { readonly: true });

// Get all collections
const collections = db.prepare("SELECT * FROM _collections").all();
console.log('Collections in DB:');
collections.forEach(c => {
  console.log(`- ${c.name} (id: ${c.id})`);
});

console.log('\n=== Verifying required collections ===');
const requiredCollections = ['users', 'departments', 'tickets', 'comments', 'ticket_history', 'attachments'];
const existingCollections = collections.map(c => c.name);

requiredCollections.forEach(name => {
  const exists = existingCollections.includes(name);
  console.log(`${exists ? '✓' : '✗'} ${name}`);
});

// Check departments
console.log('\n=== Departments ===');
const departments = db.prepare("SELECT * FROM departments").all();
console.log('Count:', departments.length);
departments.forEach(d => console.log(`- ${d.name}`));

// Check tickets
console.log('\n=== Tickets ===');
const tickets = db.prepare("SELECT * FROM tickets").all();
console.log('Count:', tickets.length);

// Check users
console.log('\n=== Users ===');
const users = db.prepare("SELECT id, email, username, role FROM users").all();
console.log('Count:', users.length);
users.slice(0, 5).forEach(u => console.log(`- ${u.email} (${u.role})`));

db.close();