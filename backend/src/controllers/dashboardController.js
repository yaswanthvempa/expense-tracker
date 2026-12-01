const asyncHandler = require('../utils/asyncHandler');
const dashboardService = require('../services/dashboardService');

const getSummary = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getDashboardSummary(req.user.id, {
    month: req.query.month,
    year: req.query.year,
  });

  res.status(200).json({
    success: true,
    data: summary,
  });
});

const getMonthly = asyncHandler(async (req, res) => {
  const monthly = await dashboardService.getMonthlyOverview(req.user.id, req.query.months);
  res.status(200).json({
    success: true,
    data: { monthly },
  });
});

const getCategories = asyncHandler(async (req, res) => {
  const breakdown = await dashboardService.getCategoryBreakdown(req.user.id, {
    month: req.query.month,
    year: req.query.year,
    type: req.query.type,
    scope: req.query.scope,
  });

  res.status(200).json({
    success: true,
    data: breakdown,
  });
});

module.exports = {
  getSummary,
  getMonthly,
  getCategories,
};
