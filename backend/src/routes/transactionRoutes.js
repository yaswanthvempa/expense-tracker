const express = require('express');
const transactionController = require('../controllers/transactionController');
const authenticate = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const {
  idParamRule,
  transactionBodyRules,
  listTransactionRules,
} = require('../validators/transactionValidator');

const router = express.Router();

router.use(authenticate);

router.get('/', listTransactionRules, validateRequest, transactionController.listTransactions);
router.get('/:id', idParamRule, validateRequest, transactionController.getTransaction);
router.post('/', transactionBodyRules, validateRequest, transactionController.createTransaction);
router.put('/:id', idParamRule, transactionBodyRules, validateRequest, transactionController.updateTransaction);
router.delete('/:id', idParamRule, validateRequest, transactionController.deleteTransaction);

module.exports = router;
