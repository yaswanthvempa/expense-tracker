const { body, param, query } = require('express-validator');

const idParamRule = [
  param('id')
    .isInt({ gt: 0 })
    .withMessage('Invalid budget ID. Must be a positive integer.'),
];

const listBudgetRules = [
  query('month')
    .optional({ checkFalsy: true })
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12.'),

  query('year')
    .optional({ checkFalsy: true })
    .isInt({ min: 2000, max: 2100 })
    .withMessage('Year must be between 2000 and 2100.'),
];

const createBudgetRules = [
  body('category_id')
    .notEmpty()
    .withMessage('Expense category is required.')
    .isInt({ gt: 0 })
    .withMessage('Please select a valid category.'),

  body('amount_limit')
    .notEmpty()
    .withMessage('Budget limit is required.')
    .isFloat({ gt: 0, max: 999999999.99 })
    .withMessage('Budget limit must be greater than zero.'),

  body('month')
    .notEmpty()
    .withMessage('Month is required.')
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12.'),

  body('year')
    .notEmpty()
    .withMessage('Year is required.')
    .isInt({ min: 2000, max: 2100 })
    .withMessage('Year must be between 2000 and 2100.'),
];

const updateBudgetRules = [
  body('amount_limit')
    .notEmpty()
    .withMessage('Budget limit is required.')
    .isFloat({ gt: 0, max: 999999999.99 })
    .withMessage('Budget limit must be greater than zero.'),
];

module.exports = {
  idParamRule,
  listBudgetRules,
  createBudgetRules,
  updateBudgetRules,
};
