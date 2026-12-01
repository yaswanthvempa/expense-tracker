const { body, param, query } = require('express-validator');

const idParamRule = [
  param('id')
    .isInt({ gt: 0 })
    .withMessage('Invalid transaction ID. Must be a positive integer.'),
];

const transactionBodyRules = [
  body('type')
    .trim()
    .notEmpty()
    .withMessage('Transaction type is required.')
    .isIn(['income', 'expense'])
    .withMessage('Transaction type must be either income or expense.'),

  body('amount')
    .notEmpty()
    .withMessage('Amount is required.')
    .isFloat({ gt: 0, max: 999999999.99 })
    .withMessage('Amount must be greater than zero.'),

  body('category_id')
    .notEmpty()
    .withMessage('Category is required.')
    .isInt({ gt: 0 })
    .withMessage('Please select a valid category.'),

  body('transaction_date')
    .notEmpty()
    .withMessage('Transaction date is required.')
    .isISO8601({ strict: true })
    .withMessage('Please provide a valid date in YYYY-MM-DD format.'),

  body('description')
    .optional({ values: 'null' })
    .trim()
    .isLength({ max: 255 })
    .withMessage('Description cannot exceed 255 characters.'),
];

const listTransactionRules = [
  query('type')
    .optional({ checkFalsy: true })
    .isIn(['income', 'expense'])
    .withMessage('Type filter must be income or expense.'),

  query('category_id')
    .optional({ checkFalsy: true })
    .isInt({ gt: 0 })
    .withMessage('Category filter must be a valid integer.'),

  query('start_date')
    .optional({ checkFalsy: true })
    .isISO8601({ strict: true })
    .withMessage('Start date must be YYYY-MM-DD.'),

  query('end_date')
    .optional({ checkFalsy: true })
    .isISO8601({ strict: true })
    .withMessage('End date must be YYYY-MM-DD.'),

  query('sort_by')
    .optional({ checkFalsy: true })
    .isIn(['transaction_date', 'amount', 'created_at'])
    .withMessage('Invalid sort field.'),

  query('sort_order')
    .optional({ checkFalsy: true })
    .isIn(['asc', 'desc', 'ASC', 'DESC'])
    .withMessage('Sort order must be asc or desc.'),

  query('page')
    .optional({ checkFalsy: true })
    .isInt({ gt: 0 })
    .withMessage('Page must be a positive integer.'),

  query('limit')
    .optional({ checkFalsy: true })
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100.'),
];

module.exports = {
  idParamRule,
  transactionBodyRules,
  listTransactionRules,
};
