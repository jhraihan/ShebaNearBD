import { mockRequest } from './utils';

let subscribed = false;

export function mockPushConfig() {
  return mockRequest({ enabled: true, public_key: 'mock-public-key' });
}

export function mockPushStatus() {
  return mockRequest({ subscribed });
}

export function mockSetPushSubscribed(value) {
  subscribed = value;
  return mockRequest(null);
}
