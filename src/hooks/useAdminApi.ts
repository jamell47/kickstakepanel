import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiResponse } from '@/lib/api';

/** Generic fetch hook that unwraps { success, data } envelope */
export function useFetch<T>(key: string[], url: string, enabled = true) {
  return useQuery({
    queryKey: key,
    queryFn: async () => {
      const res = await api.get<ApiResponse<T>>(url);
      // Check for error response (backend error handler returns { message: "..." })
      if (res.data && !res.data.success && res.data.message) {
        throw new Error(res.data.message);
      }
      // Check for standard envelope with explicit failure
      if (res.data?.success === false) {
        throw new Error(res.data?.message ?? 'Request failed');
      }
      // Return data from envelope, or the full response if no envelope
      return (res.data?.data ?? res.data) as T;
    },
    enabled,
    retry: 1,
  });
}

/** Generic POST mutation hook */
export function usePost<TVars = Record<string, unknown>, TRes = unknown>(
  url: string,
  queryKeys?: string[][]
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: TVars) => {
      const res = await api.post<ApiResponse<TRes>>(url, vars as object);
      return res.data?.data as TRes;
    },
    onSuccess: () => {
      queryKeys?.forEach((k) => qc.invalidateQueries({ queryKey: k }));
    },
  });
}

/** Generic PATCH mutation hook */
export function usePatch<TVars = Record<string, unknown>, TRes = unknown>(
  url: string,
  queryKeys?: string[][]
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: TVars) => {
      const res = await api.patch<ApiResponse<TRes>>(url, vars as object);
      return res.data?.data as TRes;
    },
    onSuccess: () => {
      queryKeys?.forEach((k) => qc.invalidateQueries({ queryKey: k }));
    },
  });
}

/** Generic DELETE mutation hook */
export function useDelete(url: string, queryKeys?: string[][]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await api.delete<ApiResponse<unknown>>(url);
      return res.data?.data;
    },
    onSuccess: () => {
      queryKeys?.forEach((k) => qc.invalidateQueries({ queryKey: k }));
    },
  });
}

