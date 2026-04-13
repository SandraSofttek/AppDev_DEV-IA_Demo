import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'pb_data', 'data.db');

try {
  const db = new Database(dbPath, { readonly: true });
  
  // Get list of tables
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('Tables:', tables.map(t => t.name));
  
  // Check if users table exists
  const hasUsers = tables.some(t => t.name === 'users');
  console.log('Has users table:', hasUsers);
  
  if (hasUsers) {
    const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get();
    console.log('User count in DB:', userCount.count);
  }
  
  db.close();
} catch (e) {
  console.error('Error:', e.message);
}