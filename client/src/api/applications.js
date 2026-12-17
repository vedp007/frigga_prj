import { request } from './client';

export const applicationsApi = {
  list: (params) => request('/applications', { params }),
  stats: () => request('/applications/stats'),
  get: (id) => request(`/applications/${id}`),
  create: (data) => request('/applications', { method: 'POST', body: data }),
  update: (id, data) => request(`/applications/${id}`, { method: 'PATCH', body: data }),
  remove: (id) => request(`/applications/${id}`, { method: 'DELETE' }),
};
