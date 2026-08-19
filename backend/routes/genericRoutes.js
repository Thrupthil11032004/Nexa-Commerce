const express = require('express');
const crudFactory = require('../utils/crudFactory');
const { authenticate, authorize } = require('../middleware/auth');

// Builds an Express router with standard list/get/create/update/delete routes
// for a straightforward table (categories, brands, suppliers, warehouses, coupons...).
function buildRouter({ table, searchable, sortDefault, writeRoles = ['admin', 'manager'], deleteRoles = ['admin'] }) {
  const router = express.Router();
  const handlers = crudFactory({ table, searchable, sortDefault });

  router.use(authenticate);
  router.get('/', handlers.list);
  router.get('/:id', handlers.getOne);
  router.post('/', authorize(...writeRoles), handlers.create);
  router.put('/:id', authorize(...writeRoles), handlers.update);
  router.delete('/:id', authorize(...deleteRoles), handlers.remove);
  return router;
}

module.exports = {
  categoryRoutes: buildRouter({ table: 'categories', searchable: ['name'], sortDefault: 'id' }),
  brandRoutes: buildRouter({ table: 'brands', searchable: ['name'], sortDefault: 'id' }),
  supplierRoutes: buildRouter({ table: 'suppliers', searchable: ['name', 'email', 'city'], sortDefault: 'id' }),
  warehouseRoutes: buildRouter({ table: 'warehouses', searchable: ['name', 'city'], sortDefault: 'id' }),
  couponRoutes: buildRouter({ table: 'coupons', searchable: ['code'], sortDefault: 'id' }),
  campaignRoutes: buildRouter({ table: 'campaigns', searchable: ['name', 'channel'], sortDefault: 'id' }),
  reviewRoutes: buildRouter({ table: 'reviews', searchable: [], sortDefault: 'id', writeRoles: ['admin', 'manager', 'analyst'] }),
  returnRoutes: buildRouter({ table: 'returns_refunds', searchable: [], sortDefault: 'id' }),
  notificationRoutes: buildRouter({ table: 'notifications', searchable: ['title'], sortDefault: 'id', writeRoles: ['admin', 'manager', 'analyst'] }),
  paymentRoutes: buildRouter({ table: 'payments', searchable: ['transaction_ref'], sortDefault: 'id' }),
  activityLogRoutes: buildRouter({ table: 'activity_logs', searchable: ['action', 'module'], sortDefault: 'id', writeRoles: ['admin'] }),
  settingRoutes: buildRouter({ table: 'settings', searchable: ['setting_key'], sortDefault: 'id', writeRoles: ['admin'] }),
};
