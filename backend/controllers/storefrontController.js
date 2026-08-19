const { pool } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');

// ---------------------------------------------------------------------------
// Products (public browsing — no login required, active/in-stock catalog only)
// ---------------------------------------------------------------------------

const listProducts = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 12, 60);
  const offset = (page - 1) * limit;
  const { search = '', category_id, brand_id, minPrice, maxPrice } = req.query;

  const conditions = ["p.status = 'active'"];
  const params = [];
  if (search) { conditions.push('(p.name LIKE ? OR p.description LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
  if (category_id) { conditions.push('p.category_id = ?'); params.push(category_id); }
  if (brand_id) { conditions.push('p.brand_id = ?'); params.push(brand_id); }
  if (minPrice) { conditions.push('p.selling_price >= ?'); params.push(minPrice); }
  if (maxPrice) { conditions.push('p.selling_price <= ?'); params.push(maxPrice); }

  const where = `WHERE ${conditions.join(' AND ')}`;

  const [rows] = await pool.query(
    `SELECT p.id, p.name, p.sku, p.description, p.image_url, p.selling_price, p.discount_percent,
            p.tax_percent, p.stock_quantity, p.rating, p.warranty_months,
            c.name AS category_name, b.name AS brand_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN brands b ON b.id = p.brand_id
     ${where}
     ORDER BY p.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM products p ${where}`, params);

  res.json({ success: true, data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

const getProduct = asyncHandler(async (req, res) => {
  const [[product]] = await pool.query(
    `SELECT p.id, p.name, p.sku, p.description, p.image_url, p.selling_price, p.discount_percent,
            p.tax_percent, p.stock_quantity, p.rating, p.warranty_months,
            c.name AS category_name, b.name AS brand_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN brands b ON b.id = p.brand_id
     WHERE p.id = ? AND p.status = 'active'`,
    [req.params.id]
  );
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

  const [reviews] = await pool.query(
    `SELECT r.id, r.rating, r.comment, r.sentiment, r.created_at, CONCAT(c.first_name,' ',c.last_name) AS customer_name
     FROM reviews r JOIN customers c ON c.id = r.customer_id
     WHERE r.product_id = ? ORDER BY r.created_at DESC LIMIT 20`,
    [req.params.id]
  );

  res.json({ success: true, data: { ...product, reviews } });
});

const listCategories = asyncHandler(async (_req, res) => {
  const [rows] = await pool.query('SELECT id, name FROM categories ORDER BY name ASC');
  res.json({ success: true, data: rows });
});

// ---------------------------------------------------------------------------
// Cart (scoped to the logged-in customer — req.customer.id from the JWT)
// ---------------------------------------------------------------------------

const getCart = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT ci.id, ci.quantity, p.id AS product_id, p.name, p.image_url, p.selling_price,
            p.discount_percent, p.stock_quantity
     FROM cart ci JOIN products p ON p.id = ci.product_id
     WHERE ci.customer_id = ? ORDER BY ci.id DESC`,
    [req.customer.id]
  );
  res.json({ success: true, data: rows });
});

const addToCart = asyncHandler(async (req, res) => {
  const { product_id, quantity = 1 } = req.body;
  if (!product_id) return res.status(400).json({ success: false, message: 'product_id is required' });

  const [[existing]] = await pool.query(
    'SELECT id, quantity FROM cart WHERE customer_id = ? AND product_id = ?',
    [req.customer.id, product_id]
  );
  if (existing) {
    await pool.query('UPDATE cart SET quantity = quantity + ? WHERE id = ?', [quantity, existing.id]);
  } else {
    await pool.query('INSERT INTO cart (customer_id, product_id, quantity) VALUES (?,?,?)', [req.customer.id, product_id, quantity]);
  }
  res.status(201).json({ success: true, message: 'Added to cart' });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body;
  if (!quantity || quantity < 1) {
    await pool.query('DELETE FROM cart WHERE id = ? AND customer_id = ?', [req.params.id, req.customer.id]);
    return res.json({ success: true, message: 'Removed from cart' });
  }
  await pool.query('UPDATE cart SET quantity = ? WHERE id = ? AND customer_id = ?', [quantity, req.params.id, req.customer.id]);
  res.json({ success: true, message: 'Cart updated' });
});

const removeCartItem = asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM cart WHERE id = ? AND customer_id = ?', [req.params.id, req.customer.id]);
  res.json({ success: true, message: 'Removed from cart' });
});

// ---------------------------------------------------------------------------
// Wishlist
// ---------------------------------------------------------------------------

const getWishlist = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT w.id AS wishlist_id, p.* FROM wishlist w JOIN products p ON p.id = w.product_id
     WHERE w.customer_id = ? ORDER BY w.id DESC`,
    [req.customer.id]
  );
  res.json({ success: true, data: rows });
});

const toggleWishlist = asyncHandler(async (req, res) => {
  const { product_id } = req.body;
  const [[existing]] = await pool.query('SELECT id FROM wishlist WHERE customer_id = ? AND product_id = ?', [req.customer.id, product_id]);
  if (existing) {
    await pool.query('DELETE FROM wishlist WHERE id = ?', [existing.id]);
    return res.json({ success: true, message: 'Removed from wishlist', data: { wishlisted: false } });
  }
  await pool.query('INSERT INTO wishlist (customer_id, product_id) VALUES (?,?)', [req.customer.id, product_id]);
  res.json({ success: true, message: 'Added to wishlist', data: { wishlisted: true } });
});

// ---------------------------------------------------------------------------
// Orders — this is where the storefront and the admin dashboard meet.
// Placing an order here writes to the exact same `orders`/`order_items`
// tables (and decrements the exact same stock) that the admin Orders,
// Dashboard and Inventory pages already read from — so a customer checkout
// shows up for staff immediately, and a broadcast notification is raised
// so it surfaces on the admin Notifications page too.
// ---------------------------------------------------------------------------

const placeOrder = asyncHandler(async (req, res) => {
  const { shipping_address, shipping_city, shipping_state, shipping_country, payment_method, coupon_code, shipping_charge = 0 } = req.body;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [cartItems] = await conn.query(
      `SELECT ci.product_id, ci.quantity, p.name, p.selling_price, p.cost_price, p.tax_percent, p.stock_quantity
       FROM cart ci JOIN products p ON p.id = ci.product_id
       WHERE ci.customer_id = ? FOR UPDATE`,
      [req.customer.id]
    );
    if (!cartItems.length) {
      throw Object.assign(new Error('Your cart is empty'), { statusCode: 400 });
    }

    let subtotal = 0;
    let taxAmount = 0;
    const priced = [];
    for (const item of cartItems) {
      if (item.stock_quantity < item.quantity) {
        throw Object.assign(new Error(`Insufficient stock for ${item.name}`), { statusCode: 409 });
      }
      const unitPrice = Number(item.selling_price);
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;
      taxAmount += lineTotal * (Number(item.tax_percent) / 100);
      priced.push({ ...item, unitPrice, lineTotal });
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
       shipping_country, payment_method) VALUES (?,?,'pending',?,?,?,?,?,?,?,?,?,?,?)`,
      [orderNumber, req.customer.id, subtotal, taxAmount, shipping_charge, discountAmount, totalAmount,
        couponId, shipping_address, shipping_city, shipping_state, shipping_country, payment_method]
    );
    const orderId = orderResult.insertId;

    for (const item of priced) {
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price, cost_price, line_total) VALUES (?,?,?,?,?,?)',
        [orderId, item.product_id, item.quantity, item.unitPrice, item.cost_price, item.lineTotal]
      );
      await conn.query('UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?', [item.quantity, item.product_id]);
      await conn.query(
        'INSERT INTO inventory_movements (product_id, movement_type, quantity, reference) VALUES (?,\'outbound\',?,?)',
        [item.product_id, item.quantity, orderNumber]
      );
    }

    await conn.query('INSERT INTO payments (order_id, amount, method, status) VALUES (?,?,?,\'pending\')', [orderId, totalAmount, payment_method]);
    await conn.query('DELETE FROM cart WHERE customer_id = ?', [req.customer.id]);

    // Broadcast to the admin Notifications page (user_id NULL = visible to all staff)
    await conn.query(
      `INSERT INTO notifications (user_id, title, message, type) VALUES (NULL, ?, ?, 'success')`,
      ['New order placed', `${req.customer.name} placed order ${orderNumber} for ${totalAmount.toFixed(2)}`]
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

const listMyOrders = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT id, order_number, order_status, total_amount, placed_at, delivered_at FROM orders WHERE customer_id = ? ORDER BY placed_at DESC`,
    [req.customer.id]
  );
  res.json({ success: true, data: rows });
});

const getMyOrder = asyncHandler(async (req, res) => {
  const [[order]] = await pool.query('SELECT * FROM orders WHERE id = ? AND customer_id = ?', [req.params.id, req.customer.id]);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

  const [items] = await pool.query(
    `SELECT oi.*, p.name AS product_name, p.image_url FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?`,
    [req.params.id]
  );
  const [shipping] = await pool.query('SELECT * FROM shipping WHERE order_id = ?', [req.params.id]);

  res.json({ success: true, data: { ...order, items, shipping } });
});

// ---------------------------------------------------------------------------
// Reviews — also broadcast to admin notifications
// ---------------------------------------------------------------------------

const addReview = asyncHandler(async (req, res) => {
  const { product_id, rating, comment } = req.body;
  if (!product_id || !rating) return res.status(400).json({ success: false, message: 'product_id and rating are required' });

  const sentiment = rating >= 4 ? 'positive' : rating === 3 ? 'neutral' : 'negative';
  await pool.query(
    'INSERT INTO reviews (customer_id, product_id, rating, comment, sentiment) VALUES (?,?,?,?,?)',
    [req.customer.id, product_id, rating, comment || null, sentiment]
  );
  await pool.query(
    `INSERT INTO notifications (user_id, title, message, type) VALUES (NULL, ?, ?, 'info')`,
    ['New product review', `${req.customer.name} left a ${rating}-star review`]
  );

  res.status(201).json({ success: true, message: 'Review submitted' });
});

module.exports = {
  listProducts, getProduct, listCategories,
  getCart, addToCart, updateCartItem, removeCartItem,
  getWishlist, toggleWishlist,
  placeOrder, listMyOrders, getMyOrder,
  addReview,
};
