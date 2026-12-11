import { api } from './client';
import type {
  AuthResponse,
  ChangePasswordInput,
  ProfileUpdates,
  SignInInput,
  SignUpInput,
} from '../shared/types';

export const authApi = {
  signIn: ({ email, password, remember }: SignInInput) =>
    api<AuthResponse>('/auth/signin', {
      method: 'POST',
      body: { email, password, remember },
    }),

  signUp: (details: SignUpInput) =>
    api<AuthResponse>('/auth/signup', { method: 'POST', body: details }),

  signOut: () => api('/auth/signout', { method: 'POST' }),

  me: () => api<AuthResponse>('/auth/me'),

  updateProfile: (updates: ProfileUpdates) =>
    api<AuthResponse>('/user/profile', { method: 'PATCH', body: updates }),

  changePassword: (input: ChangePasswordInput) =>
    api('/auth/change-password', { method: 'POST', body: input }),
};
