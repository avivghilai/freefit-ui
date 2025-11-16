import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface Gym {
  id: number;
  name: string;
  enName?: string;
  area: {
    id: number;
    name: string;
  };
  address?: string;
  phone?: string;
  price?: number;
  location: {
    lat: number;
    lng: number;
  };
  distanceKm?: number;
  categories: Array<{
    id: number;
    name: string;
  }>;
  flags: {
    isStudio: boolean;
    isClassSchedule: boolean;
    isLimitedToCompanies: boolean;
  };
  logoUrl?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface Area {
  id: number;
  name: string;
  location?: {
    lat: number;
    lng: number;
  };
}

export interface GymsResponse {
  items: Gym[];
  total: number;
  limit: number;
  offset: number;
}

export interface GymsParams {
  q?: string;
  area_id?: number;
  lat?: number;
  lng?: number;
  radius_km?: number;
  ne_lat?: number;
  ne_lng?: number;
  sw_lat?: number;
  sw_lng?: number;
  categories?: string;
  sort?: 'distance' | 'price' | 'name';
  limit?: number;
  offset?: number;
}

export const gymsApi = {
  getGyms: async (params: GymsParams = {}): Promise<GymsResponse> => {
    const response = await api.get<GymsResponse>('/gyms', { params });
    return response.data;
  },

  getGym: async (id: number): Promise<Gym> => {
    const response = await api.get<Gym>(`/gyms/${id}`);
    return response.data;
  },

  getCategories: async (): Promise<{ items: Category[] }> => {
    const response = await api.get<{ items: Category[] }>('/categories');
    return response.data;
  },

  getAreas: async (): Promise<{ items: Area[] }> => {
    const response = await api.get<{ items: Area[] }>('/areas');
    return response.data;
  },
};

