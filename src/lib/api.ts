/// <reference types="vite/client" />

import axios from 'axios';

const TOKEN_KEY = 'kickstake_admin_token';

/**
 * Centralized API base URL.
 * Defaults to the production backend on Render.
 * Override locally with VITE_API_BASE_URL (e.g. http://192.168.1.100:4000/api).
 */
export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL || 'https://adminkickstake.onrender.com/api';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Only redirect to login on 401 for authenticated requests, not login attempts
    if (err.response?.status === 401 && !err.config?.url?.includes('/auth/login')) {
      clearToken();
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

/** Standard API response envelope */
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
}

/** Unwrap data from Axios response */
export const unwrap = <T>(res: { data: T }): T => res.data;

