import { workers } from './workers';
import { mockError, mockPaginate, mockRequest } from './utils';

const savedIds = [11];

for (const worker of workers) worker.is_favourite = savedIds.includes(worker.id);

export function mockFavourites({ page = 1 } = {}) {
  const saved = savedIds
    .map((id) => workers.find((worker) => worker.id === id))
    .filter((worker) => worker && !worker.is_suspended);
  return mockRequest(mockPaginate(saved, Number(page)));
}

export function mockSetFavourite({ id, saved }) {
  const worker = workers.find((entry) => entry.id === Number(id));
  if (!worker) return mockError(404, 'Not found.', {}, { code: 'not_found' });
  const index = savedIds.indexOf(worker.id);
  if (index !== -1) savedIds.splice(index, 1);
  if (saved) savedIds.unshift(worker.id);
  worker.is_favourite = saved;
  return mockRequest(null);
}
