import api from './api';

export async function loginRequest(credentials) {
  const res = await api.post('/auth/login', credentials);
  return res.data.data;
}

export async function registerRequest(payload) {
  const res = await api.post('/auth/register', payload);
  return res.data.data;
}

export async function getMeRequest() {
  const res = await api.get('/auth/me');
  return res.data.data.user;
}
