const { pool } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');

const list = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 10, 100);
  const offset = (page - 1) * limit;
  const { search = '', category_id, brand_id, status, minPrice, maxPrice, lowStock } = req.query;

  const conditions = [];
  const params = [];
  if (search) { conditions.push('(p.name LIKE ? OR p.sku LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
  if (category_id) { conditions.push('p.category_id = ?'); params.push(category_id); }
  if (brand_id) { conditions.push('p.brand_id = ?'); params.push(brand_id); }
  if (status) { conditions.push('p.status = ?'); params.push(status); }
  if (minPrice) { conditions.push('p.selling_price >= ?'); params.push(minPrice); }
  if (maxPrice) { conditions.push('p.selling_price <= ?'); params.push(maxPrice); }
  if (lowStock === 'true') { conditions.push('p.stock_quantity <= p.reorder_level'); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT p.*, c.name AS category_name, b.name AS brand_name, s.name AS supplier_name, w.name AS warehouse_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN brands b ON b.id = p.brand_id
     LEFT JOIN suppliers s ON s.id = p.supplier_id
     LEFT JOIN warehouses w ON w.id = p.warehouse_id
     ${where}
     ORDER BY p.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM products p ${where}`, params);

  res.json({ success: true, data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

const getOne = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT p.*, c.name AS category_name, b.name AS brand_name, s.name AS supplier_name, w.name AS warehouse_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN brands b ON b.id = p.brand_id
     LEFT JOIN suppliers s ON s.id = p.supplier_id
     LEFT JOIN warehouses w ON w.id = p.warehouse_id
     WHERE p.id = ?`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, data: rows[0] });
});

const create = asyncHandler(async (req, res) => {
  const [result] = await pool.query('INSERT INTO products SET ?', [req.body]);
  res.status(201).json({ success: true, message: 'Product created', data: { id: result.insertId, ...req.body } });
});

const update = asyncHandler(async (req, res) => {
  await pool.query('UPDATE products SET ? WHERE id = ?', [req.body, req.params.id]);
  res.json({ success: true, message: 'Product updated' });
});

const remove = asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Product deleted' });
});

// PATCH /api/products/:id/stock  { quantity, movement_type, notes }
const adjustStock = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { quantity, movement_type = 'adjustment', warehouse_id, notes } = req.body;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const delta = ['inbound', 'returned'].includes(movement_type) ? quantity : -quantity;
    await conn.query('UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?', [delta, id]);
    await conn.query(
      'INSERT INTO inventory_movements (product_id, warehouse_id, movement_type, quantity, notes) VALUES (?,?,?,?,?)',
      [id, warehouse_id || null, movement_type, quantity, notes || null]
    );
    await conn.commit();
    res.json({ success: true, message: 'Stock updated' });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

module.exports = { list, getOne, create, update, remove, adjustStock };
