import { areas } from './catalogData';
import { mockUsers } from './users';
import { mockRequest } from './utils';

const profile = {
  photo: null,
  default_area: null,
  stats: { bookings: 6, active: 4, completed: 1, reviews: 1, saved_workers: 1 },
};

function present() {
  const user = mockUsers.CUSTOMER;
  const area = areas.find((item) => item.id === profile.default_area) ?? null;
  return {
    full_name: user.full_name,
    phone: user.phone,
    email: user.email ?? null,
    member_since: '2026-03-01T10:00:00Z',
    ...profile,
    default_area_detail: area && {
      id: area.id,
      slug: area.slug,
      name_en: area.name_en,
      name_bn: area.name_bn,
    },
  };
}

export function mockCustomerProfile() {
  return mockRequest(present());
}

export function mockUpdateCustomerProfile(changes) {
  Object.assign(profile, changes);
  return mockRequest(present());
}

export function mockUploadCustomerPhoto(file) {
  profile.photo = URL.createObjectURL(file);
  return mockRequest(present());
}

export function mockRemoveCustomerPhoto() {
  profile.photo = null;
  return mockRequest(null);
}
