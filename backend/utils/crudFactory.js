const { pool } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * Builds a standard set of REST handlers (list, getOne, create, update, remove)
 * for a table. Keeps simple modules (categories, brands, suppliers, warehouses...)
 * from needing hand-written boilerplate, while modules with real business logic
 * (auth, orders, dashboard) get their own dedicated controllers.
 *
 * @param {object} opts
 * @param {string} opts.table - table name
 * @param {string[]} opts.searchable - columns eligible for the `search` query param
 * @param {string} opts.sortDefault - default ORDER BY column
 */
function crudFactory({ table, searchable = [], sortDefault = 'id' }) {
  const list = asyncHandler(async (req, res) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const offset = (page - 1) * limit;
    const search = req.query.search || '';
    const sortBy = req.query.sortBy || sortDefault;
    const sortDir = (req.query.sortDir || 'DESC').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    let where = '';
    const params = [];
    if (search && searchable.length) {
      where = 'WHERE ' + searchable.map((c) => `${c} LIKE ?`).join(' OR ');
      searchable.forEach(() => params.push(`%${search}%`));
    }

    const [rows] = await pool.query(
      `SELECT * FROM ${table} ${where} ORDER BY ${sortBy} ${sortDir} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM ${table} ${where}`, params);

    res.json({
      success: true,
      data: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  });

  const getOne = asyncHandler(async (req, res) => {
    const [rows] = await pool.query(`SELECT * FROM ${table} WHERE id = ?`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: `${table} record not found` });
    res.json({ success: true, data: rows[0] });
  });

  const create = asyncHandler(async (req, res) => {
    const [result] = await pool.query(`INSERT INTO ${table} SET ?`, [req.body]);
    res.status(201).json({ success: true, message: 'Created successfully', data: { id: result.insertId, ...req.body } });
  });

  const update = asyncHandler(async (req, res) => {
    await pool.query(`UPDATE ${table} SET ? WHERE id = ?`, [req.body, req.params.id]);
    res.json({ success: true, message: 'Updated successfully' });
  });

  const remove = asyncHandler(async (req, res) => {
    await pool.query(`DELETE FROM ${table} WHERE id = ?`, [req.params.id]);
    res.json({ success: true, message: 'Deleted successfully' });
  });

  return { list, getOne, create, update, remove };
}

module.exports = crudFactory;
