import api from './api';

export async function getProfile() {
  const res = await api.get('/users/profile');
  return res.data.data.user;
}

export async function updateProfile(payload) {
  const res = await api.put('/users/profile', payload);
  return res.data.data.user;
}

export async function changePassword(payload) {
  const res = await api.put('/users/change-password', payload);
  return res.data;
}
