const { pool } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/customers  - list with search, filters, pagination
const list = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 10, 100);
  const offset = (page - 1) * limit;
  const { search = '', country, segment, loyalty_status } = req.query;

  const conditions = [];
  const params = [];
  if (search) {
    conditions.push('(first_name LIKE ? OR last_name LIKE ? OR email LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (country) { conditions.push('country = ?'); params.push(country); }
  if (segment) { conditions.push('segment = ?'); params.push(segment); }
  if (loyalty_status) { conditions.push('loyalty_status = ?'); params.push(loyalty_status); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT * FROM customers ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM customers ${where}`, params);

  res.json({ success: true, data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

// GET /api/customers/:id  - profile with purchase history + CLV
const getOne = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const [[customer]] = await pool.query('SELECT * FROM customers WHERE id = ?', [id]);
  if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

  const [orders] = await pool.query(
    `SELECT id, order_number, order_status, total_amount, placed_at FROM orders WHERE customer_id = ? ORDER BY placed_at DESC`,
    [id]
  );

  const [[stats]] = await pool.query(
    `SELECT COUNT(*) as total_orders, COALESCE(SUM(total_amount),0) as lifetime_value,
            COALESCE(AVG(total_amount),0) as avg_spend
     FROM orders WHERE customer_id = ? AND order_status != 'cancelled'`,
    [id]
  );

  res.json({
    success: true,
    data: {
      ...customer,
      orders,
      analytics: {
        totalOrders: stats.total_orders,
        lifetimeValue: Number(stats.lifetime_value),
        averageSpend: Number(stats.avg_spend),
        purchaseFrequency: orders.length
          ? (stats.total_orders / Math.max(1, monthsSince(customer.registered_at))).toFixed(2)
          : 0,
      },
    },
  });
});

function monthsSince(date) {
  const diff = Date.now() - new Date(date).getTime();
  return Math.max(1, Math.round(diff / (1000 * 60 * 60 * 24 * 30)));
}

const create = asyncHandler(async (req, res) => {
  const [result] = await pool.query('INSERT INTO customers SET ?', [req.body]);
  res.status(201).json({ success: true, message: 'Customer created', data: { id: result.insertId, ...req.body } });
});

const update = asyncHandler(async (req, res) => {
  await pool.query('UPDATE customers SET ? WHERE id = ?', [req.body, req.params.id]);
  res.json({ success: true, message: 'Customer updated' });
});

const remove = asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM customers WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Customer deleted' });
});

module.exports = { list, getOne, create, update, remove };
