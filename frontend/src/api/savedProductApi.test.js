import api from '../axiosConfig';
import { listSavedProducts, removeSavedProduct, saveProduct } from './savedProductApi';

jest.mock('../axiosConfig', () => ({ get: jest.fn(), put: jest.fn(), delete: jest.fn() }));
beforeEach(() => jest.clearAllMocks());
const id = 'a'.repeat(24);

test('TC-F02 save sends an empty body and unwraps the item', async () => {
  const signal = new AbortController().signal;
  api.put.mockResolvedValue({ data: { item: { productId: id, savedAt: '2026-12-04T09:00:00Z' } } });
  expect(await saveProduct(id, { signal })).toEqual({ productId: id, savedAt: '2026-12-04T09:00:00Z' });
  expect(api.put).toHaveBeenCalledWith(`/api/saved-products/${id}`, {}, { signal });
});
test('TC-F02 remove uses DELETE on the same path and never reports a failed call as success', async () => {
  api.delete.mockResolvedValueOnce({ status: 204 });
  await removeSavedProduct(id);
  expect(api.delete).toHaveBeenCalledWith(`/api/saved-products/${id}`, {});
  const failure = new Error('offline'); api.delete.mockRejectedValueOnce(failure);
  await expect(removeSavedProduct(id)).rejects.toBe(failure);
});
test('TC-F03 list unwraps the saved items', async () => {
  api.get.mockResolvedValue({ data: { items: [{ productId: id, savedAt: '2026-12-04T09:00:00Z', product: null }] } });
  expect(await listSavedProducts()).toEqual([{ productId: id, savedAt: '2026-12-04T09:00:00Z', product: null }]);
  expect(api.get).toHaveBeenCalledWith('/api/saved-products', {});
});
