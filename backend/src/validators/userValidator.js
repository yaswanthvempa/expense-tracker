const { body } = require('express-validator');

const updateProfileRules = [
  body('full_name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters.'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .normalizeEmail(),

  body('currency')
    .trim()
    .notEmpty()
    .withMessage('Currency is required.')
    .isIn(['INR', 'USD', 'EUR', 'GBP'])
    .withMessage('Currency must be INR, USD, EUR, or GBP.'),

  body('monthly_income_goal')
    .optional({ values: 'null' })
    .isFloat({ min: 0, max: 999999999 })
    .withMessage('Monthly income goal must be zero or a positive number.'),
];

const changePasswordRules = [
  body('current_password')
    .notEmpty()
    .withMessage('Current password is required.'),

  body('new_password')
    .notEmpty()
    .withMessage('New password is required.')
    .isLength({ min: 8, max: 72 })
    .withMessage('New password must be at least 8 characters long.')
    .matches(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .withMessage('New password must include at least one letter and one number.'),

  body('confirm_new_password')
    .notEmpty()
    .withMessage('Please confirm your new password.')
    .custom((value, { req }) => {
      if (value !== req.body.new_password) {
        throw new Error('New password confirmation does not match.');
      }
      return true;
    }),
];

module.exports = {
  updateProfileRules,
  changePasswordRules,
};
