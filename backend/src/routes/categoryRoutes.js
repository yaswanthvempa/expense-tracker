const express = require('express');
const categoryController = require('../controllers/categoryController');
const authenticate = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const {
  idParamRule,
  listCategoryRules,
  categoryRules,
} = require('../validators/categoryValidator');

const router = express.Router();

router.use(authenticate);

router.get('/', listCategoryRules, validateRequest, categoryController.listCategories);
router.post('/', categoryRules, validateRequest, categoryController.createCategory);
router.put('/:id', idParamRule, categoryRules, validateRequest, categoryController.updateCategory);
router.delete('/:id', idParamRule, validateRequest, categoryController.deleteCategory);

module.exports = router;
