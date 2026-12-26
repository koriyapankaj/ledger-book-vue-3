export interface User {
  id: number;
  name: string;
  email: string;
  avatar?: string | null;
  provider?: string | null;
  /** False for people who only use Google. Missing in data saved by an older version of the app. */
  has_password?: boolean;
  currency: string;
  timezone: string;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  financial_summary: {
    total_assets: number;
    total_liabilities: number;
    net_worth: number;
  };
}

export interface AuthResponse {
  message: string;
  user: User;
  token: string;
}

export interface RegisterResponse {
  message: string;
  email: string;
  requires_verification: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  currency?: string;
  timezone?: string;
}

export interface ProfileResponse {
  message: string;
  user: User;
}

export interface ChangePasswordData {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export interface ResetPasswordData {
  email: string;
  token: string;
  password: string;
  password_confirmation: string;
}

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
}