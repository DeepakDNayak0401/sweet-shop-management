import fs from 'fs';
import path from 'path';
import pool from './index';

async function initDb() {
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'setup.sql'), 'utf8');
    await pool.query(sql);
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  initDb();
}