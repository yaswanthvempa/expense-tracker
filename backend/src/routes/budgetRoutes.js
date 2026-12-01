const express = require('express');
const budgetController = require('../controllers/budgetController');
const authenticate = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const {
  idParamRule,
  listBudgetRules,
  createBudgetRules,
  updateBudgetRules,
} = require('../validators/budgetValidator');

const router = express.Router();

router.use(authenticate);

router.get('/', listBudgetRules, validateRequest, budgetController.listBudgets);
router.post('/', createBudgetRules, validateRequest, budgetController.createBudget);
router.put('/:id', idParamRule, updateBudgetRules, validateRequest, budgetController.updateBudget);
router.delete('/:id', idParamRule, validateRequest, budgetController.deleteBudget);

module.exports = router;
