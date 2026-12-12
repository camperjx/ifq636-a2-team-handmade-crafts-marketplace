import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Simulate } from 'react-dom/test-utils';
import { MemoryRouter } from 'react-router-dom';
import SavedProducts from './SavedProducts';
import { listSavedProducts, removeSavedProduct } from '../api/savedProductApi';

const mockAuth = { status: 'authenticated', user: { id: 'buyer-a', role: 'buyer' }, getRevision: () => 1 };
jest.mock('../context/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('../api/savedProductApi', () => ({ listSavedProducts: jest.fn(), removeSavedProduct: jest.fn() }));
global.IS_REACT_ACT_ENVIRONMENT = true;
const mug = { id: 'a'.repeat(24), title: 'Ceramic Mug', description: 'Mug', category: 'Ceramics', priceCents: 2500, status: 'active' };
const items = [
  { productId: mug.id, savedAt: '2026-12-04T09:00:00Z', product: mug },
  { productId: 'b'.repeat(24), savedAt: '2026-12-01T09:00:00Z', product: null },
];
let container, root;
beforeEach(() => { jest.clearAllMocks(); container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); });
const render = () => act(async () => root.render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><SavedProducts /></MemoryRouter>));
const removeButtons = () => [...container.querySelectorAll('button')].filter(node => /Remov/.test(node.textContent));

test('TC-F03 lists active and unavailable items without leaking unavailable details', async () => {
  listSavedProducts.mockResolvedValue(items);
  await render();
  expect(container.textContent).toContain('2 saved');
  expect(container.textContent).toContain('Ceramic Mug');
  const unavailable = container.querySelector('.unavailable-saved');
  expect(unavailable.textContent).toContain('Product no longer available');
  expect(unavailable.querySelector('a')).toBeNull();
  expect(unavailable.textContent).not.toMatch(/AUD|\$/);
});
test('TC-F03 removes an item only after the server confirms, then shows the empty state', async () => {
  listSavedProducts.mockResolvedValue(items);
  let finish; removeSavedProduct.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  await render();
  act(() => Simulate.click(removeButtons()[1]));
  expect(container.textContent).toContain('Removing…');
  expect(container.textContent).toContain('Product no longer available');
  await act(async () => finish());
  expect(container.textContent).not.toContain('Product no longer available');
  expect(container.textContent).toContain('1 saved');
  removeSavedProduct.mockResolvedValueOnce();
  await act(async () => Simulate.click(removeButtons()[0]));
  expect(container.textContent).toContain('No saved products yet.');
  expect(container.querySelector('a[href="/products"]').textContent).toBe('Browse products');
});
test('TC-F03 a failed remove keeps the item', async () => {
  listSavedProducts.mockResolvedValue(items);
  removeSavedProduct.mockRejectedValueOnce({ response: { status: 400, data: {} } });
  await render();
  await act(async () => Simulate.click(removeButtons()[0]));
  expect(container.textContent).toContain('We could not remove this product.');
  expect(container.textContent).toContain('Ceramic Mug');
});
test('TC-F03 a load error offers Retry and is not shown as an empty list', async () => {
  listSavedProducts.mockRejectedValueOnce({ response: { status: 503, data: {} } }).mockResolvedValueOnce([]);
  await render();
  expect(container.textContent).toContain('We could not load your saved products.');
  expect(container.textContent).not.toContain('No saved products yet.');
  await act(async () => Simulate.click([...container.querySelectorAll('button')].find(node => node.textContent === 'Retry')));
  expect(container.textContent).toContain('No saved products yet.');
});
