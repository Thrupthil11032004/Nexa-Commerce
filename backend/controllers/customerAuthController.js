const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { pool } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');
require('dotenv').config();

function signCustomerToken(customer) {
  return jwt.sign(
    { id: customer.id, email: customer.email, name: `${customer.first_name} ${customer.last_name}`, type: 'customer' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function publicCustomer(c) {
  const { password_hash, reset_token, reset_token_expires, ...safe } = c;
  return safe;
}

// POST /api/customer-auth/register
// Creates a brand-new customer account. If an email already exists as a
// customer *record* (e.g. seeded/imported by an admin) but has no password
// yet, this "claims" that record instead of creating a duplicate — so a
// customer's storefront account lines up with any purchase history staff
// may have already entered for them.
const register = asyncHandler(async (req, res) => {
  const { first_name, last_name, email, password, phone, city, state, country } = req.body;
  if (!first_name || !last_name || !email || !password) {
    return res.status(400).json({ success: false, message: 'first_name, last_name, email and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
  }

  const [existing] = await pool.query('SELECT * FROM customers WHERE email = ?', [email]);
  const passwordHash = await bcrypt.hash(password, 12);

  let customer;
  if (existing.length) {
    if (existing[0].password_hash) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    }
    // Claim the existing customer record (created previously by an admin/import)
    await pool.query(
      'UPDATE customers SET password_hash = ?, first_name = ?, last_name = ?, phone = COALESCE(?, phone), is_active = 1 WHERE id = ?',
      [passwordHash, first_name, last_name, phone || null, existing[0].id]
    );
    customer = { ...existing[0], first_name, last_name };
  } else {
    const [result] = await pool.query(
      `INSERT INTO customers (first_name, last_name, email, password_hash, phone, city, state, country, loyalty_status, segment, is_active)
       VALUES (?,?,?,?,?,?,?,?,'bronze','new',1)`,
      [first_name, last_name, email, passwordHash, phone || null, city || null, state || null, country || null]
    );
    customer = { id: result.insertId, first_name, last_name, email };
  }

  const token = signCustomerToken(customer);
  res.status(201).json({ success: true, message: 'Account created', data: { customer: publicCustomer(customer), token } });
});

// POST /api/customer-auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'email and password are required' });
  }

  const [rows] = await pool.query('SELECT * FROM customers WHERE email = ? AND is_active = 1', [email]);
  if (!rows.length || !rows[0].password_hash) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  const customer = rows[0];
  const isMatch = await bcrypt.compare(password, customer.password_hash);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  await pool.query('UPDATE customers SET last_login = NOW() WHERE id = ?', [customer.id]);

  const token = signCustomerToken(customer);
  res.json({ success: true, message: 'Login successful', data: { customer: publicCustomer(customer), token } });
});

// GET /api/customer-auth/me
const me = asyncHandler(async (req, res) => {
  const [[customer]] = await pool.query('SELECT * FROM customers WHERE id = ?', [req.customer.id]);
  if (!customer) return res.status(404).json({ success: false, message: 'Account not found' });
  res.json({ success: true, data: publicCustomer(customer) });
});

// PUT /api/customer-auth/me
const updateMe = asyncHandler(async (req, res) => {
  const allowed = ['first_name', 'last_name', 'phone', 'address', 'city', 'state', 'country', 'postal_code'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  if (Object.keys(updates).length) {
    await pool.query('UPDATE customers SET ? WHERE id = ?', [updates, req.customer.id]);
  }
  const [[customer]] = await pool.query('SELECT * FROM customers WHERE id = ?', [req.customer.id]);
  res.json({ success: true, message: 'Profile updated', data: publicCustomer(customer) });
});

// POST /api/customer-auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const [rows] = await pool.query('SELECT id FROM customers WHERE email = ?', [email]);
  if (!rows.length) {
    return res.json({ success: true, message: 'If that email exists, a reset link has been sent' });
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + 60 * 60 * 1000);
  await pool.query('UPDATE customers SET reset_token = ?, reset_token_expires = ? WHERE email = ?', [resetToken, expires, email]);

  res.json({
    success: true,
    message: 'If that email exists, a reset link has been sent',
    devResetToken: process.env.NODE_ENV !== 'production' ? resetToken : undefined,
  });
});

// POST /api/customer-auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  const [rows] = await pool.query(
    'SELECT id FROM customers WHERE reset_token = ? AND reset_token_expires > NOW()',
    [token]
  );
  if (!rows.length) {
    return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await pool.query(
    'UPDATE customers SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?',
    [passwordHash, rows[0].id]
  );

  res.json({ success: true, message: 'Password reset successful. Please log in.' });
});

module.exports = { register, login, me, updateMe, forgotPassword, resetPassword };
