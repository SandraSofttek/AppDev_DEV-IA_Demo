import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Check auxiliary.db
const auxPath = path.join(__dirname, 'pb_data', 'auxiliary.db');
try {
  const auxDb = new Database(auxPath, { readonly: true });
  const tables = auxDb.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('=== auxiliary.db tables ===');
  console.log(tables.map(t => t.name));
  
  // Try to query users in auxiliary
  try {
    const users = auxDb.prepare("SELECT email, username, role FROM users LIMIT 10").all();
    console.log('\n=== Users in auxiliary.db ===');
    console.log(users);
  } catch(e) {
    console.log('No users table in auxiliary');
  }
  auxDb.close();
} catch(e) {
  console.log('Error reading auxiliary:', e.message);
}

// Check data.db
const dataPath = path.join(__dirname, 'pb_data', 'data.db');
try {
  const dataDb = new Database(dataPath, { readonly: true });
  const users = dataDb.prepare("SELECT email, username, role FROM users LIMIT 10").all();
  console.log('\n=== Users in data.db ===');
  console.log(users);
  dataDb.close();
} catch(e) {
  console.log('Error reading data:', e.message);
}