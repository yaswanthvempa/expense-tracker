const express = require('express');
const { query } = require('express-validator');
const dashboardController = require('../controllers/dashboardController');
const authenticate = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(authenticate);

const periodRules = [
  query('month').optional({ checkFalsy: true }).isInt({ min: 1, max: 12 }).withMessage('Invalid month.'),
  query('year').optional({ checkFalsy: true }).isInt({ min: 2000, max: 2100 }).withMessage('Invalid year.'),
];

router.get('/summary', periodRules, validateRequest, dashboardController.getSummary);
router.get(
  '/monthly',
  [query('months').optional({ checkFalsy: true }).isInt({ min: 1, max: 12 }).withMessage('Months must be 1–12.')],
  validateRequest,
  dashboardController.getMonthly
);
router.get(
  '/categories',
  [
    ...periodRules,
    query('type').optional({ checkFalsy: true }).isIn(['income', 'expense']).withMessage('Invalid type.'),
    query('scope').optional({ checkFalsy: true }).isIn(['month', 'all']).withMessage('Invalid scope.'),
  ],
  validateRequest,
  dashboardController.getCategories
);

module.exports = router;
