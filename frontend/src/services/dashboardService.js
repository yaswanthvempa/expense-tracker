import api from './api';

export async function getDashboardSummary(params = {}) {
  const res = await api.get('/dashboard/summary', { params });
  return res.data.data;
}

export async function getMonthlyOverview(months = 6) {
  const res = await api.get('/dashboard/monthly', { params: { months } });
  return res.data.data.monthly;
}

export async function getCategoryBreakdown(params = {}) {
  const res = await api.get('/dashboard/categories', { params });
  return res.data.data;
}
