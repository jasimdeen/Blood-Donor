import axios, { type AxiosRequestConfig } from 'axios';
import { isSupabaseConfigured } from './supabaseClient.ts';
import { handleSupabaseRequest } from './supabaseApi.ts';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

const apiBaseUrl =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || '/api';

const httpApi = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

httpApi.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

httpApi.interceptors.response.use((response) => {
  const contentType = String(response.headers?.['content-type'] || '').toLowerCase();
  if (
    contentType.includes('text/html') ||
    (typeof response.data === 'string' && response.data.trimStart().startsWith('<'))
  ) {
    return Promise.reject(
      new Error('Backend API is unavailable on static hosting (received HTML instead of JSON).')
    );
  }
  return response;
});

async function dispatchSupabase<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig
): Promise<{ data: T }> {
  const params = (config?.params && typeof config.params === 'object' ? config.params : {}) as Record<
    string,
    unknown
  >;
  const data = (await handleSupabaseRequest(method, url, body, params)) as T;
  return { data };
}

export const api = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  get<T = any>(url: string, config?: AxiosRequestConfig): Promise<{ data: T }> {
    if (isSupabaseConfigured) return dispatchSupabase<T>('GET', url, undefined, config);
    return httpApi.get<T>(url, config);
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  post<T = any>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<{ data: T }> {
    if (isSupabaseConfigured) return dispatchSupabase<T>('POST', url, data, config);
    return httpApi.post<T>(url, data, config);
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  put<T = any>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<{ data: T }> {
    if (isSupabaseConfigured) return dispatchSupabase<T>('PUT', url, data, config);
    return httpApi.put<T>(url, data, config);
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  patch<T = any>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<{ data: T }> {
    if (isSupabaseConfigured) return dispatchSupabase<T>('PATCH', url, data, config);
    return httpApi.patch<T>(url, data, config);
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<{ data: T }> {
    if (isSupabaseConfigured) return dispatchSupabase<T>('DELETE', url, undefined, config);
    return httpApi.delete<T>(url, config);
  },
};

export function extractApiError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string } | undefined;
    if (data?.error) return data.error;
    if (err.message) return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
