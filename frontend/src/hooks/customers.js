import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  mockCustomerProfile,
  mockRemoveCustomerPhoto,
  mockUpdateCustomerProfile,
  mockUploadCustomerPhoto,
} from '@/mocks/customers';
import { shrinkImage } from '@/lib/images';
import { api, apiOrMock } from './request';

const PROFILE_KEY = ['customers', 'me'];

export function useCustomerProfile({ enabled = true } = {}) {
  return useQuery({
    queryKey: PROFILE_KEY,
    queryFn: () =>
      apiOrMock(
        () => api.get('/customers/me/'),
        () => mockCustomerProfile(),
      ),
    enabled,
  });
}

function useProfileMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (profile) => {
      if (profile) queryClient.setQueryData(PROFILE_KEY, profile);
      else queryClient.invalidateQueries({ queryKey: PROFILE_KEY });
    },
  });
}

export function useUpdateCustomerProfile() {
  return useProfileMutation((changes) =>
    apiOrMock(
      () => api.patch('/customers/me/', changes),
      () => mockUpdateCustomerProfile(changes),
    ),
  );
}

export function useUploadCustomerPhoto() {
  return useProfileMutation(async (file) => {
    const photo = await shrinkImage(file, 800);
    return apiOrMock(
      () => {
        const form = new FormData();
        form.append('photo', photo);
        return api.post('/customers/me/photo/', form);
      },
      () => mockUploadCustomerPhoto(photo),
    );
  });
}

export function useRemoveCustomerPhoto() {
  return useProfileMutation(() =>
    apiOrMock(
      () => api.delete('/customers/me/photo/'),
      () => mockRemoveCustomerPhoto(),
    ),
  );
}
