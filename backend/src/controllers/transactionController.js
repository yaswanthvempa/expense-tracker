const asyncHandler = require('../utils/asyncHandler');
const transactionService = require('../services/transactionService');

const listTransactions = asyncHandler(async (req, res) => {
  const result = await transactionService.listTransactions(req.user.id, req.query);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const getTransaction = asyncHandler(async (req, res) => {
  const transaction = await transactionService.getTransactionById(req.user.id, Number(req.params.id));
  res.status(200).json({
    success: true,
    data: { transaction },
  });
});

const createTransaction = asyncHandler(async (req, res) => {
  const { type, amount, category_id, description, transaction_date } = req.body;
  const transaction = await transactionService.createTransaction(req.user.id, {
    type,
    amount,
    category_id,
    description,
    transaction_date,
  });

  res.status(201).json({
    success: true,
    message: 'Transaction recorded successfully.',
    data: { transaction },
  });
});

const updateTransaction = asyncHandler(async (req, res) => {
  const { type, amount, category_id, description, transaction_date } = req.body;
  const transaction = await transactionService.updateTransaction(
    req.user.id,
    Number(req.params.id),
    { type, amount, category_id, description, transaction_date }
  );

  res.status(200).json({
    success: true,
    message: 'Transaction updated successfully.',
    data: { transaction },
  });
});

const deleteTransaction = asyncHandler(async (req, res) => {
  await transactionService.deleteTransaction(req.user.id, Number(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Transaction deleted successfully.',
  });
});

module.exports = {
  listTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
