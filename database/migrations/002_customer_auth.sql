-- ============================================================
-- Migration: add storefront login support to the customers table
-- Run this once against an existing nexacommerce_db database:
--   mysql -u root -p nexacommerce_db < database/migrations/002_customer_auth.sql
-- (A fresh install via database/schema.sql already includes these columns.)
-- ============================================================

USE nexacommerce_db;

ALTER TABLE customers
  ADD COLUMN password_hash VARCHAR(255) NULL AFTER email,
  ADD COLUMN reset_token VARCHAR(255) NULL AFTER password_hash,
  ADD COLUMN reset_token_expires DATETIME NULL AFTER reset_token,
  ADD COLUMN last_login DATETIME NULL AFTER reset_token_expires;
