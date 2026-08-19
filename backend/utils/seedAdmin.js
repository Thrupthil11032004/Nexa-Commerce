/**
 * Creates a default admin user so you can log in on first run.
 * Usage: npm run seed:admin
 */
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
require('dotenv').config();

async function run() {
  const email = 'admin@nexacommerce.com';
  const password = 'Admin@123';
  const hash = await bcrypt.hash(password, 12);

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length) {
    console.log('Admin user already exists:', email);
    process.exit(0);
  }

  await pool.query('INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?,?)', [
    'System Admin', email, hash, 'admin',
  ]);

  console.log('✅ Admin user created');
  console.log('   email:', email);
  console.log('   password:', password);
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
