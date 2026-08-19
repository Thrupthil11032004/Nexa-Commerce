const { pool } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');
require('dotenv').config();

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

// Fallback JS linear regression forecast calculation if Python ML service is offline
async function calculateFallbackForecast(monthsAhead) {
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(placed_at, '%Y-%m-01') AS month, SUM(total_amount) AS revenue
     FROM orders
     WHERE order_status != 'cancelled'
     GROUP BY month
     ORDER BY month ASC`
  );

  if (!rows || rows.length < 2) {
    return { history: [], forecast: [], message: 'Insufficient order data to forecast.' };
  }

  const history = rows.map((r) => ({ month: r.month, revenue: Number(r.revenue) }));
  const n = history.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;

  history.forEach((h, i) => {
    sumX += i;
    sumY += h.revenue;
    sumXY += i * h.revenue;
    sumXX += i * i;
  });

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX || 1);
  const intercept = (sumY - slope * sumX) / n;
  const avgY = sumY / n;
  const trendPct = avgY > 0 ? (slope / avgY) * 100 : 0;

  const lastMonthStr = history[history.length - 1].month;
  const [lastY, lastM] = lastMonthStr.split('-').map(Number);

  const forecast = [];
  let curY = lastY;
  let curM = lastM;

  for (let i = 0; i < monthsAhead; i++) {
    curM += 1;
    if (curM > 12) { curM = 1; curY += 1; }
    const mStr = `${curY}-${String(curM).padStart(2, '0')}-01`;
    const predIdx = n + i;
    const predVal = Math.max(0, slope * predIdx + intercept);
    forecast.push({ month: mStr, revenue: Number(predVal.toFixed(2)) });
  }

  return {
    history,
    forecast,
    monthlyTrendPercent: Number(trendPct.toFixed(2)),
    message: 'Sales forecast computed via linear trend regression model.',
  };
}

// Fallback JS customer segmentation if Python ML service is offline
async function calculateFallbackSegments(nClusters) {
  const [rows] = await pool.query(
    `SELECT c.id AS customer_id,
            CONCAT(c.first_name, ' ', c.last_name) AS name,
            DATEDIFF(CURDATE(), MAX(o.placed_at)) AS recency_days,
            COUNT(o.id) AS frequency,
            COALESCE(SUM(o.total_amount), 0) AS monetary
     FROM customers c
     LEFT JOIN orders o ON o.customer_id = c.id AND o.order_status != 'cancelled'
     GROUP BY c.id`
  );

  const customers = rows.map((c) => {
    const monetary = Number(c.monetary);
    const frequency = Number(c.frequency);
    let label = 'New / Occasional';
    if (monetary >= 10000 || frequency >= 4) label = 'High Value';
    else if (monetary >= 3000 || frequency >= 2) label = 'Growing';
    else if (c.recency_days > 120 || frequency === 0) label = 'At Risk / Low Engagement';

    return {
      customer_id: c.customer_id,
      name: c.name,
      recency_days: c.recency_days || 999,
      frequency,
      monetary,
      cluster_label: label,
    };
  });

  const groupMap = {};
  customers.forEach((c) => {
    const l = c.cluster_label;
    if (!groupMap[l]) groupMap[l] = { cluster_label: l, customers: 0, total_spend: 0, total_orders: 0 };
    groupMap[l].customers += 1;
    groupMap[l].total_spend += c.monetary;
    groupMap[l].total_orders += c.frequency;
  });

  const segments = Object.values(groupMap).map((g) => ({
    cluster_label: g.cluster_label,
    customers: g.customers,
    avg_spend: Number((g.total_spend / g.customers).toFixed(2)),
    avg_orders: Number((g.total_orders / g.customers).toFixed(1)),
  }));

  return {
    segments,
    customers,
    message: `Segmented ${customers.length} customers into ${segments.length} groups using RFM analytics.`,
  };
}

// GET /api/ml/forecast/sales?months_ahead=3
const getSalesForecast = asyncHandler(async (req, res) => {
  const monthsAhead = req.query.months_ahead || 3;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const response = await fetch(`${ML_SERVICE_URL}/forecast/sales?months_ahead=${monthsAhead}`, { signal: controller.signal });
    clearTimeout(timeout);

    if (response.ok) {
      const data = await response.json();
      return res.json(data);
    }
  } catch (err) {
    // Python microservice offline — use built-in SQL model
  }

  const fallback = await calculateFallbackForecast(Number(monthsAhead));
  res.json({ success: true, data: fallback });
});

// GET /api/ml/segments/customers?n_clusters=4
const getCustomerSegments = asyncHandler(async (req, res) => {
  const nClusters = req.query.n_clusters || 4;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const response = await fetch(`${ML_SERVICE_URL}/segments/customers?n_clusters=${nClusters}`, { signal: controller.signal });
    clearTimeout(timeout);

    if (response.ok) {
      const data = await response.json();
      return res.json(data);
    }
  } catch (err) {
    // Python microservice offline — use built-in SQL model
  }

  const fallback = await calculateFallbackSegments(Number(nClusters));
  res.json({ success: true, data: fallback });
});

module.exports = { getSalesForecast, getCustomerSegments };
