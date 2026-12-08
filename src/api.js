import axios from 'axios';
import { supabase, isSupabaseConfigured } from './lib/supabaseClient';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'https://medplus-backend-brkh.onrender.com',
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
  },
});

API.interceptors.request.use(
  async (config) => {
    let token = localStorage.getItem('medpulse_token') || localStorage.getItem('medplus_token');
    if (!token && isSupabaseConfigured && supabase) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          token = session.access_token;
          localStorage.setItem('medpulse_token', token);
        }
      } catch {
        // Proceed unauthenticated for public endpoints
      }
    }
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('medplus_token');
      localStorage.removeItem('medplus_user');
      localStorage.removeItem('medpulse_token');
      localStorage.removeItem('medpulse_user');
    }
    return Promise.reject(error);
  }
);

// Lightweight in-memory cache for the doctor directory bootstrap payload
let bootstrapCache = null;
let bootstrapCachedAt = 0;
let bootstrapInFlight = null;
const BOOTSTRAP_TTL_MS = 60_000;

export const fetchDoctorBootstrap = async (force = false) => {
  const now = Date.now();
  if (!force && bootstrapCache && now - bootstrapCachedAt < BOOTSTRAP_TTL_MS) {
    return bootstrapCache;
  }
  if (!force && bootstrapInFlight) {
    return bootstrapInFlight;
  }

  bootstrapInFlight = API.get('/api/doctors/bootstrap')
    .then((res) => {
      bootstrapCache = res.data;
      bootstrapCachedAt = Date.now();
      return bootstrapCache;
    })
    .finally(() => {
      bootstrapInFlight = null;
    });

  return bootstrapInFlight;
};

export const invalidateDoctorBootstrapCache = () => {
  bootstrapCache = null;
  bootstrapCachedAt = 0;
};

export default API;
