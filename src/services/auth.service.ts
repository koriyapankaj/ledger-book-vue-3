import { api } from './api';
import type {
  AuthResponse,
  ChangePasswordData,
  LoginCredentials,
  ProfileResponse,
  RegisterData,
  RegisterResponse,
  ResetPasswordData,
  User,
} from '@/types';

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/login', credentials);
    return data;
  },

  async register(userData: RegisterData): Promise<RegisterResponse> {
    const { data } = await api.post<RegisterResponse>('/register', userData);
    return data;
  },

  async googleLogin(idToken: string): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/google', { id_token: idToken });
    return data;
  },

  async verifyEmailCode(email: string, code: string): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/email/verify-code', { email, code });
    return data;
  },

  async resendVerificationCode(email: string): Promise<{ message: string; already_verified?: boolean }> {
    const { data } = await api.post<{ message: string; already_verified?: boolean }>('/email/resend-code', {
      email,
    });
    return data;
  },

  async me(): Promise<{ user: User }> {
    const { data } = await api.get<{ user: User }>('/me');
    return data;
  },

  async updateProfile(profile: { name: string; timezone: string }): Promise<ProfileResponse> {
    const { data } = await api.patch<ProfileResponse>('/me', profile);
    return data;
  },

  async changePassword(passwords: ChangePasswordData): Promise<ProfileResponse> {
    const { data } = await api.put<ProfileResponse>('/me/password', passwords);
    return data;
  },

  /** Sends a code to the new address. The email changes in confirmNewEmail. */
  async requestNewEmail(email: string, currentPassword: string): Promise<{ message: string; email: string }> {
    const { data } = await api.post<{ message: string; email: string }>('/me/email', {
      email,
      current_password: currentPassword,
    });
    return data;
  },

  async confirmNewEmail(code: string): Promise<ProfileResponse> {
    const { data } = await api.post<ProfileResponse>('/me/email/confirm', { code });
    return data;
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>('/forgot-password', { email });
    return data;
  },

  async resetPassword(reset: ResetPasswordData): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>('/reset-password', reset);
    return data;
  },

  async logout(): Promise<void> {
    await api.post('/logout');
  },

  async logoutAll(): Promise<void> {
    await api.post('/logout-all');
  },
};