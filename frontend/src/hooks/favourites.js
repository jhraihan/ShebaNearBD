import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { mockFavourites, mockSetFavourite } from '@/mocks/favourites';
import { api, apiOrMock } from './request';

export function useFavourites({ page = 1, enabled = true } = {}) {
  return useQuery({
    queryKey: ['workers', 'favourites', page],
    queryFn: () =>
      apiOrMock(
        () => api.get('/workers/favourites/', { params: { page } }),
        () => mockFavourites({ page }),
      ),
    enabled,
  });
}

export function useSetFavourite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, saved }) =>
      apiOrMock(
        () =>
          saved ? api.put(`/workers/${id}/favourite/`) : api.delete(`/workers/${id}/favourite/`),
        () => mockSetFavourite({ id, saved }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workers'] }),
  });
}
