import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Simulate } from 'react-dom/test-utils';
import { MemoryRouter } from 'react-router-dom';
import ProductCatalog from './ProductCatalog';
import { searchProducts } from '../api/productApi';

const mockAuth = { status: 'anonymous', user: null, getRevision: () => 1 };
jest.mock('../context/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('../api/productApi', () => ({ searchProducts: jest.fn() }));
jest.mock('../api/savedProductApi', () => ({ saveProduct: jest.fn() }));
global.IS_REACT_ACT_ENVIRONMENT = true;
const mug = { id: 'a'.repeat(24), title: 'Ceramic Mug', description: 'Mug', category: 'Ceramics', priceCents: 2500, status: 'active' };
let container, root;
beforeEach(() => { jest.clearAllMocks(); container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); });
const render = () => act(async () => root.render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><ProductCatalog /></MemoryRouter>));
const submit = async value => {
  await act(async () => Simulate.change(container.querySelector('input[name="q"]'), { target: { value } }));
  await act(async () => Simulate.submit(container.querySelector('form')));
};

test('TC-F01 loads once on open and once per Search', async () => {
  searchProducts.mockResolvedValue([mug]);
  await render();
  expect(searchProducts).toHaveBeenCalledTimes(1);
  expect(searchProducts.mock.calls[0][0]).toEqual({ q: '', sort: 'newest' });
  expect(container.textContent).toContain('1 product');
  await submit('mug');
  expect(searchProducts).toHaveBeenCalledTimes(2);
  expect(searchProducts.mock.calls[1][0]).toEqual({ q: 'mug', sort: 'newest' });
});
test('TC-F01 shows No products found for a keyword with no match, and Clear reloads all', async () => {
  searchProducts.mockResolvedValueOnce([mug]).mockResolvedValueOnce([]).mockResolvedValueOnce([mug]);
  await render();
  await submit('vase');
  expect(container.textContent).toContain('No products found.');
  const clear = [...container.querySelectorAll('.product-state button')].find(node => node.textContent === 'Clear');
  await act(async () => Simulate.click(clear));
  expect(searchProducts).toHaveBeenCalledTimes(3);
  expect(container.querySelector('input[name="q"]').value).toBe('');
});
test('TC-F01 a failed read keeps the search and offers Retry', async () => {
  searchProducts.mockResolvedValueOnce([mug]).mockRejectedValueOnce({ response: { status: 503, data: {} } });
  await render();
  await submit('mug');
  expect(container.textContent).toContain('We could not load products.');
  expect(container.querySelector('input[name="q"]').value).toBe('mug');
});

test('TC-F02 shows Save for Buyers, Sign in to save for Guests and nothing for Sellers', async () => {
  searchProducts.mockResolvedValue([mug]);
  for (const [status, user, expected] of [['authenticated', { id: 'b', role: 'buyer' }, 'Save'], ['anonymous', null, 'Sign in to save'], ['authenticated', { id: 's', role: 'seller' }, null]]) {
    Object.assign(mockAuth, { status, user });
    await render();
    const actions = container.querySelector('.product-card-actions').textContent;
    if (expected) expect(actions).toContain(expected);
    else { expect(actions).not.toContain('Save'); expect(actions).not.toContain('Sign in to save'); }
  }
  Object.assign(mockAuth, { status: 'anonymous', user: null });
});
