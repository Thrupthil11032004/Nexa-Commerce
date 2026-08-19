const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');
const bcrypt = require('bcryptjs');
const { asyncHandler } = require('../middleware/errorHandler');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('admin'));

router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, name, email, role, is_active, last_login, created_at FROM users ORDER BY id DESC'
  );
  res.json({ success: true, data: rows });
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const { name, role, is_active } = req.body;
  await pool.query('UPDATE users SET name = ?, role = ?, is_active = ? WHERE id = ?', [
    name, role, is_active, req.params.id,
  ]);
  res.json({ success: true, message: 'User updated' });
}));

router.patch('/:id/password', asyncHandler(async (req, res) => {
  const passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, req.params.id]);
  res.json({ success: true, message: 'Password updated' });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'User deleted' });
}));

module.exports = router;
