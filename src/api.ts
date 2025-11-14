import axios from 'axios';
import { SERVER_BASE_URL } from './config';

export const api = axios.create({ baseURL: `${SERVER_BASE_URL}/api` });

export function setAuthToken(token?: string) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

export type Role = 'user' | 'driver';
