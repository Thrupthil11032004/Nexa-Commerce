const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { pool } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');
require('dotenv').config();

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}

// POST /api/auth/register  (admin-only in production; open here for demo/first-run)
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'name, email and password are required' });
  }

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length) {
    return res.status(409).json({ success: false, message: 'Email already registered' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [name, email, passwordHash, role || 'analyst']
  );

  const user = { id: result.insertId, name, email, role: role || 'analyst' };
  const token = signToken(user);
  res.status(201).json({ success: true, message: 'Registered successfully', data: { user, token } });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'email and password are required' });
  }

  const [rows] = await pool.query('SELECT * FROM users WHERE email = ? AND is_active = 1', [email]);
  if (!rows.length) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  const user = rows[0];
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  await pool.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

  const token = signToken(user);
  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      token,
    },
  });
});

// GET /api/auth/me
const me = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT id, name, email, role, last_login, created_at FROM users WHERE id = ?', [req.user.id]);
  res.json({ success: true, data: rows[0] });
});

// POST /api/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);

  // Always respond success to avoid leaking which emails are registered.
  if (!rows.length) {
    return res.json({ success: true, message: 'If that email exists, a reset link has been sent' });
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await pool.query('UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE email = ?', [
    resetToken,
    expires,
    email,
  ]);

  // In production this would be emailed via nodemailer (see utils/mailer.js).
  // Returned here directly so the flow is testable without SMTP configured.
  res.json({
    success: true,
    message: 'If that email exists, a reset link has been sent',
    devResetToken: process.env.NODE_ENV !== 'production' ? resetToken : undefined,
  });
});

// POST /api/auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  const [rows] = await pool.query(
    'SELECT id FROM users WHERE reset_token = ? AND reset_token_expires > NOW()',
    [token]
  );
  if (!rows.length) {
    return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await pool.query(
    'UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?',
    [passwordHash, rows[0].id]
  );

  res.json({ success: true, message: 'Password reset successful. Please log in.' });
});

module.exports = { register, login, me, forgotPassword, resetPassword };
