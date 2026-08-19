const { pool } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/dashboard/kpis
// Returns the core KPI card values shown at the top of the dashboard.
const getKpis = asyncHandler(async (req, res) => {
  const [[revenue]] = await pool.query(
    `SELECT COALESCE(SUM(total_amount),0) AS total_revenue,
            COUNT(*) AS total_orders,
            COALESCE(AVG(total_amount),0) AS avg_order_value
     FROM orders WHERE order_status != 'cancelled'`
  );

  const [[profit]] = await pool.query(
    `SELECT COALESCE(SUM((oi.unit_price - oi.cost_price) * oi.quantity),0) AS gross_profit
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     WHERE o.order_status != 'cancelled'`
  );

  const [statusCounts] = await pool.query(
    `SELECT order_status, COUNT(*) as cnt FROM orders GROUP BY order_status`
  );
  const statusMap = Object.fromEntries(statusCounts.map((r) => [r.order_status, r.cnt]));

  const [[inventory]] = await pool.query(
    `SELECT COALESCE(SUM(stock_quantity * cost_price),0) AS inventory_value,
            SUM(CASE WHEN stock_quantity <= reorder_level THEN 1 ELSE 0 END) AS low_stock_count
     FROM products`
  );

  const [[customers]] = await pool.query(
    `SELECT COUNT(*) AS total_customers,
            SUM(CASE WHEN segment = 'loyal' THEN 1 ELSE 0 END) AS loyal_customers
     FROM customers`
  );

  const [[refunds]] = await pool.query(
    `SELECT COUNT(*) as refund_orders FROM orders WHERE order_status = 'returned'`
  );

  const totalOrders = revenue.total_orders || 1;
  const repeatCustomerRate = customers.total_customers
    ? ((customers.loyal_customers / customers.total_customers) * 100).toFixed(2)
    : 0;
  const refundPercentage = ((refunds.refund_orders / totalOrders) * 100).toFixed(2);

  res.json({
    success: true,
    data: {
      totalRevenue: Number(revenue.total_revenue),
      grossProfit: Number(profit.gross_profit),
      netProfit: Number(profit.gross_profit) * 0.85, // approximation after operating costs
      totalOrders: revenue.total_orders,
      completedOrders: statusMap.delivered || 0,
      pendingOrders: (statusMap.pending || 0) + (statusMap.processing || 0),
      cancelledOrders: statusMap.cancelled || 0,
      returnedOrders: statusMap.returned || 0,
      averageOrderValue: Number(revenue.avg_order_value),
      inventoryValue: Number(inventory.inventory_value),
      lowStockProducts: inventory.low_stock_count,
      totalCustomers: customers.total_customers,
      repeatCustomerRate: Number(repeatCustomerRate),
      refundPercentage: Number(refundPercentage),
    },
  });
});

// GET /api/dashboard/revenue-trend?months=6
// Monthly revenue + order count for line/area charts.
const getRevenueTrend = asyncHandler(async (req, res) => {
  const months = parseInt(req.query.months) || 6;
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(placed_at, '%Y-%m') AS month,
            COALESCE(SUM(total_amount),0) AS revenue,
            COUNT(*) AS orders
     FROM orders
     WHERE placed_at >= DATE_SUB(CURDATE(), INTERVAL ? MONTH)
       AND order_status != 'cancelled'
     GROUP BY month ORDER BY month ASC`,
    [months]
  );
  res.json({ success: true, data: rows });
});

// GET /api/dashboard/sales-by-category
const getSalesByCategory = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.name AS category, COALESCE(SUM(oi.line_total),0) AS revenue
     FROM order_items oi
     JOIN products p ON p.id = oi.product_id
     JOIN categories c ON c.id = p.category_id
     JOIN orders o ON o.id = oi.order_id AND o.order_status != 'cancelled'
     GROUP BY c.name ORDER BY revenue DESC`
  );
  res.json({ success: true, data: rows });
});

// GET /api/dashboard/top-products?limit=5
const getTopProducts = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit) || 5;
  const [rows] = await pool.query(
    `SELECT p.id, p.name, p.sku, SUM(oi.quantity) AS units_sold,
            COALESCE(SUM(oi.line_total),0) AS revenue
     FROM order_items oi
     JOIN products p ON p.id = oi.product_id
     JOIN orders o ON o.id = oi.order_id AND o.order_status != 'cancelled'
     GROUP BY p.id ORDER BY revenue DESC LIMIT ?`,
    [limit]
  );
  res.json({ success: true, data: rows });
});

// GET /api/dashboard/order-status-breakdown  (for pie/donut chart)
const getOrderStatusBreakdown = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT order_status AS status, COUNT(*) as count FROM orders GROUP BY order_status`
  );
  res.json({ success: true, data: rows });
});

// GET /api/dashboard/sales-by-geography
const getSalesByGeography = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT shipping_country AS country, COALESCE(SUM(total_amount),0) AS revenue, COUNT(*) as orders
     FROM orders WHERE order_status != 'cancelled'
     GROUP BY shipping_country ORDER BY revenue DESC`
  );
  res.json({ success: true, data: rows });
});

// GET /api/dashboard/payment-methods
const getPaymentMethodBreakdown = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT method, status, COUNT(*) as count, COALESCE(SUM(amount),0) as amount
     FROM payments GROUP BY method, status`
  );
  res.json({ success: true, data: rows });
});

// GET /api/dashboard/customer-segments
const getCustomerSegments = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT segment, COUNT(*) as count FROM customers GROUP BY segment`
  );
  res.json({ success: true, data: rows });
});

module.exports = {
  getKpis,
  getRevenueTrend,
  getSalesByCategory,
  getTopProducts,
  getOrderStatusBreakdown,
  getSalesByGeography,
  getPaymentMethodBreakdown,
  getCustomerSegments,
};
