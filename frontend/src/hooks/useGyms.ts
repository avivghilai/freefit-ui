import { useQuery } from '@tanstack/react-query';
import { gymsApi, GymsParams } from '../services/api';

export const useGyms = (params: GymsParams = {}) => {
  return useQuery({
    queryKey: ['gyms', params],
    queryFn: () => gymsApi.getGyms(params),
    staleTime: 30000, // 30 seconds
  });
};

export const useCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => gymsApi.getCategories(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useAreas = () => {
  return useQuery({
    queryKey: ['areas'],
    queryFn: () => gymsApi.getAreas(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

