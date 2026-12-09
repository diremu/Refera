import { api } from './client.js';

export const authApi = {

  signIn: ({ email, password, remember }) =>
    api('/auth/signin', { method: 'POST', body: { email, password, remember } }),

  signUp: (details) => api('/auth/signup', { method: 'POST', body: details }),

  signOut: () => api('/auth/signout', { method: 'POST' }),

  me: () => api('/auth/me'),

  updateProfile: (updates) => api('/user/profile', { method: 'PATCH', body: updates }),

  changePassword: ({ currentPassword, newPassword }) =>
    api('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }),
};
