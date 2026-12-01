import api from './api';

export async function getCategories(type = null) {
  const res = await api.get('/categories', {
    params: type ? { type } : {},
  });
  return res.data.data.categories;
}

export async function createCategory(payload) {
  const res = await api.post('/categories', payload);
  return res.data.data.category;
}

export async function updateCategory(id, payload) {
  const res = await api.put(`/categories/${id}`, payload);
  return res.data.data.category;
}

export async function deleteCategory(id) {
  const res = await api.delete(`/categories/${id}`);
  return res.data;
}
