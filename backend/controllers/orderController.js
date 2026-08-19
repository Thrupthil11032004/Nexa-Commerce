const { pool } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/orders - list with filters, pagination
const list = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 10, 100);
  const offset = (page - 1) * limit;
  const { search = '', status, customer_id, payment_method, fromDate, toDate, minAmount, maxAmount } = req.query;

  const conditions = [];
  const params = [];
  if (search) { conditions.push('(o.order_number LIKE ? OR c.email LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
  if (status) { conditions.push('o.order_status = ?'); params.push(status); }
  if (customer_id) { conditions.push('o.customer_id = ?'); params.push(customer_id); }
  if (payment_method) { conditions.push('o.payment_method = ?'); params.push(payment_method); }
  if (fromDate) { conditions.push('o.placed_at >= ?'); params.push(fromDate); }
  if (toDate) { conditions.push('o.placed_at <= ?'); params.push(toDate); }
  if (minAmount) { conditions.push('o.total_amount >= ?'); params.push(minAmount); }
  if (maxAmount) { conditions.push('o.total_amount <= ?'); params.push(maxAmount); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT o.*, CONCAT(c.first_name,' ',c.last_name) AS customer_name, c.email AS customer_email
     FROM orders o JOIN customers c ON c.id = o.customer_id
     ${where} ORDER BY o.placed_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) as total FROM orders o JOIN customers c ON c.id = o.customer_id ${where}`,
    params
  );

  res.json({ success: true, data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

// GET /api/orders/:id - full order detail with items, payment, shipping
const getOne = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const [[order]] = await pool.query(
    `SELECT o.*, CONCAT(c.first_name,' ',c.last_name) AS customer_name, c.email AS customer_email
     FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.id = ?`,
    [id]
  );
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

  const [items] = await pool.query(
    `SELECT oi.*, p.name AS product_name, p.sku FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?`,
    [id]
  );
  const [payments] = await pool.query('SELECT * FROM payments WHERE order_id = ?', [id]);
  const [shipping] = await pool.query('SELECT * FROM shipping WHERE order_id = ?', [id]);

  res.json({ success: true, data: { ...order, items, payments, shipping } });
});

// POST /api/orders
// Body: { customer_id, items: [{product_id, quantity}], payment_method, shipping_address, ..., coupon_code }
// Creates the order, order_items, decrements stock, and creates a pending payment record — all in one transaction.
const create = asyncHandler(async (req, res) => {
  const {
    customer_id, items, payment_method, shipping_address, shipping_city,
    shipping_state, shipping_country, warehouse_id, coupon_code, shipping_charge = 0,
  } = req.body;

  if (!customer_id || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ success: false, message: 'customer_id and at least one item are required' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Price the line items from current product data (never trust client-sent prices)
    let subtotal = 0;
    let taxAmount = 0;
    const priced = [];
    for (const item of items) {
      const [[product]] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [item.product_id]);
      if (!product) throw Object.assign(new Error(`Product ${item.product_id} not found`), { statusCode: 404 });
      if (product.stock_quantity < item.quantity) {
        throw Object.assign(new Error(`Insufficient stock for ${product.name}`), { statusCode: 409 });
      }
      const unitPrice = Number(product.selling_price);
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;
      taxAmount += lineTotal * (Number(product.tax_percent) / 100);
      priced.push({ ...item, unitPrice, costPrice: product.cost_price, lineTotal });
    }

    let discountAmount = 0;
    let couponId = null;
    if (coupon_code) {
      const [[coupon]] = await conn.query(
        `SELECT * FROM coupons WHERE code = ? AND is_active = 1 AND CURDATE() BETWEEN valid_from AND valid_to`,
        [coupon_code]
      );
      if (coupon && subtotal >= Number(coupon.min_order_value)) {
        discountAmount = coupon.discount_type === 'percent'
          ? subtotal * (Number(coupon.discount_value) / 100)
          : Number(coupon.discount_value);
        couponId = coupon.id;
        await conn.query('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', [coupon.id]);
      }
    }

    const totalAmount = subtotal + taxAmount + Number(shipping_charge) - discountAmount;
    const orderNumber = `ORD-${Date.now()}`;

    const [orderResult] = await conn.query(
      `INSERT INTO orders (order_number, customer_id, order_status, subtotal, tax_amount, shipping_charge,
       discount_amount, total_amount, coupon_id, shipping_address, shipping_city, shipping_state,
       shipping_country, payment_method, warehouse_id)
       VALUES (?,?,'pending',?,?,?,?,?,?,?,?,?,?,?,?)`,
      [orderNumber, customer_id, subtotal, taxAmount, shipping_charge, discountAmount, totalAmount,
        couponId, shipping_address, shipping_city, shipping_state, shipping_country, payment_method, warehouse_id]
    );
    const orderId = orderResult.insertId;

    for (const item of priced) {
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price, cost_price, line_total) VALUES (?,?,?,?,?,?)',
        [orderId, item.product_id, item.quantity, item.unitPrice, item.costPrice, item.lineTotal]
      );
      await conn.query('UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?', [item.quantity, item.product_id]);
      await conn.query(
        'INSERT INTO inventory_movements (product_id, warehouse_id, movement_type, quantity, reference) VALUES (?,?,?,?,?)',
        [item.product_id, warehouse_id || null, 'outbound', item.quantity, orderNumber]
      );
    }

    await conn.query(
      'INSERT INTO payments (order_id, amount, method, status) VALUES (?,?,?,\'pending\')',
      [orderId, totalAmount, payment_method]
    );

    await conn.commit();
    res.status(201).json({ success: true, message: 'Order placed successfully', data: { id: orderId, order_number: orderNumber, totalAmount } });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// PATCH /api/orders/:id/status
const updateStatus = asyncHandler(async (req, res) => {
  const { order_status } = req.body;
  const valid = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];
  if (!valid.includes(order_status)) {
    return res.status(400).json({ success: false, message: 'Invalid order status' });
  }
  const extra = order_status === 'delivered' ? ', delivered_at = NOW()' : '';
  await pool.query(`UPDATE orders SET order_status = ? ${extra} WHERE id = ?`, [order_status, req.params.id]);
  res.json({ success: true, message: 'Order status updated' });
});

const remove = asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM orders WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Order deleted' });
});

module.exports = { list, getOne, create, updateStatus, remove };
