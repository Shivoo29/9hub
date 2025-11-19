import axios, { AxiosInstance, AxiosError } from 'axios';
import { useAuthStore } from '@/lib/stores/authStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const API_VERSION = 'v1';

class APIClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: `${API_URL}/api/${API_VERSION}`,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor - add auth token
    this.client.interceptors.request.use(
      (config) => {
        const token = useAuthStore.getState().accessToken;
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor - handle token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as any;

        // If 401 and we haven't tried to refresh yet
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          const refreshToken = useAuthStore.getState().refreshToken;
          if (refreshToken) {
            try {
              const response = await axios.post(`${API_URL}/api/${API_VERSION}/auth/refresh`, {
                refreshToken,
              });

              const { accessToken } = response.data.data;
              useAuthStore.getState().setAccessToken(accessToken);

              originalRequest.headers.Authorization = `Bearer ${accessToken}`;
              return this.client(originalRequest);
            } catch (refreshError) {
              useAuthStore.getState().logout();
              return Promise.reject(refreshError);
            }
          }
        }

        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async signup(data: { email: string; password: string; username: string }) {
    const response = await this.client.post('/auth/signup', data);
    return response.data;
  }

  async login(data: { email: string; password: string }) {
    const response = await this.client.post('/auth/login', data);
    return response.data;
  }

  async logout(refreshToken: string) {
    const response = await this.client.post('/auth/logout', { refreshToken });
    return response.data;
  }

  async getMe() {
    const response = await this.client.get('/auth/me');
    return response.data;
  }

  // Community endpoints
  async getCommunities(params?: any) {
    const response = await this.client.get('/communities', { params });
    return response.data;
  }

  async getCommunity(id: string) {
    const response = await this.client.get(`/communities/${id}`);
    return response.data;
  }

  async createCommunity(data: any) {
    const response = await this.client.post('/communities', data);
    return response.data;
  }

  async updateCommunity(id: string, data: any) {
    const response = await this.client.put(`/communities/${id}`, data);
    return response.data;
  }

  async deleteCommunity(id: string) {
    const response = await this.client.delete(`/communities/${id}`);
    return response.data;
  }

  async joinCommunity(id: string) {
    const response = await this.client.post(`/communities/${id}/join`);
    return response.data;
  }

  async leaveCommunity(id: string) {
    const response = await this.client.post(`/communities/${id}/leave`);
    return response.data;
  }

  async getCommunityMembers(id: string) {
    const response = await this.client.get(`/communities/${id}/members`);
    return response.data;
  }

  async getCommunityStats(id: string) {
    const response = await this.client.get(`/communities/${id}/stats`);
    return response.data;
  }
}

export const apiClient = new APIClient();
