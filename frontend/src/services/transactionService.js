import api from './api';

export async function getTransactions(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, val]) => val !== '' && val !== null && val !== undefined)
  );
  const res = await api.get('/transactions', { params: cleanParams });
  return res.data.data;
}

export async function getTransactionById(id) {
  const res = await api.get(`/transactions/${id}`);
  return res.data.data.transaction;
}

export async function createTransaction(payload) {
  const res = await api.post('/transactions', payload);
  return res.data.data.transaction;
}

export async function updateTransaction(id, payload) {
  const res = await api.put(`/transactions/${id}`, payload);
  return res.data.data.transaction;
}

export async function deleteTransaction(id) {
  const res = await api.delete(`/transactions/${id}`);
  return res.data;
}
