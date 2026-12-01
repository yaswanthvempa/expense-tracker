const asyncHandler = require('../utils/asyncHandler');
const budgetService = require('../services/budgetService');

const listBudgets = asyncHandler(async (req, res) => {
  const budgets = await budgetService.listBudgets(req.user.id, {
    month: req.query.month,
    year: req.query.year,
  });

  res.status(200).json({
    success: true,
    data: { budgets },
  });
});

const createBudget = asyncHandler(async (req, res) => {
  const { category_id, amount_limit, month, year } = req.body;
  const budget = await budgetService.createBudget(req.user.id, {
    category_id,
    amount_limit,
    month,
    year,
  });

  res.status(201).json({
    success: true,
    message: 'Monthly budget created successfully.',
    data: { budget },
  });
});

const updateBudget = asyncHandler(async (req, res) => {
  const { amount_limit } = req.body;
  const budget = await budgetService.updateBudget(req.user.id, Number(req.params.id), {
    amount_limit,
  });

  res.status(200).json({
    success: true,
    message: 'Budget limit updated successfully.',
    data: { budget },
  });
});

const deleteBudget = asyncHandler(async (req, res) => {
  await budgetService.deleteBudget(req.user.id, Number(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Budget deleted successfully.',
  });
});

module.exports = {
  listBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
};
