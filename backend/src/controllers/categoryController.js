const asyncHandler = require('../utils/asyncHandler');
const categoryService = require('../services/categoryService');

const listCategories = asyncHandler(async (req, res) => {
  const categories = await categoryService.listCategories(req.user.id, req.query.type || null);
  res.status(200).json({
    success: true,
    data: { categories },
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const { name, type } = req.body;
  const category = await categoryService.createCategory(req.user.id, { name, type });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    data: { category },
  });
});

const updateCategory = asyncHandler(async (req, res) => {
  const { name, type } = req.body;
  const category = await categoryService.updateCategory(
    req.user.id,
    Number(req.params.id),
    { name, type }
  );

  res.status(200).json({
    success: true,
    message: 'Category updated successfully.',
    data: { category },
  });
});

const deleteCategory = asyncHandler(async (req, res) => {
  await categoryService.deleteCategory(req.user.id, Number(req.params.id));

  res.status(200).json({
    success: true,
    message: 'Category deleted. Existing transaction history has been preserved.',
  });
});

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
