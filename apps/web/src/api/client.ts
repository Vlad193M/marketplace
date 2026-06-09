import axios, { AxiosError } from 'axios';
import { getToken, clearSession } from '../auth/storage';

// Shape of the API's error responses (see the API errorHandler middleware).
interface ApiErrorBody {
  error: string;
  message: string;
  details?: { path: string; message: string }[];
}

const baseURL = import.meta.env.VITE_API_URL;
if (!baseURL) {
  // Fail loud in dev rather than firing requests at the Vite origin.
  throw new Error('VITE_API_URL is not set — copy apps/web/.env.example to .env.local');
}

export const apiClient = axios.create({ baseURL });

// Attach the JWT to every request when a session exists.
apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle session expiry: a 401 on a non-auth endpoint means the stored token is
// gone/invalid, so clear it and bounce to login. Auth endpoints (login/register)
// also return 401 on bad credentials — those must surface to the form instead.
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    const url = error.config?.url ?? '';
    const isAuthRequest = url.includes('/auth/');
    if (status === 401 && !isAuthRequest && getToken()) {
      clearSession();
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  },
);

/** Extracts a human-readable message from an API/axios error for display. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (error instanceof AxiosError) {
    const body = error.response?.data as ApiErrorBody | undefined;
    if (body?.details?.length) {
      return body.details.map((d) => d.message).join(', ');
    }
    if (body?.message) return body.message;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
