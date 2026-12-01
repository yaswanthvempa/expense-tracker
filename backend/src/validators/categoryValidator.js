const { body, param, query } = require('express-validator');

const idParamRule = [
  param('id')
    .isInt({ gt: 0 })
    .withMessage('Invalid category ID. Must be a positive integer.'),
];

const listCategoryRules = [
  query('type')
    .optional()
    .isIn(['income', 'expense'])
    .withMessage('Category type filter must be income or expense.'),
];

const categoryRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Category name is required.')
    .isLength({ min: 1, max: 50 })
    .withMessage('Category name cannot exceed 50 characters.'),

  body('type')
    .trim()
    .notEmpty()
    .withMessage('Category type is required.')
    .isIn(['income', 'expense'])
    .withMessage('Category type must be either income or expense.'),
];

module.exports = {
  idParamRule,
  listCategoryRules,
  categoryRules,
};
