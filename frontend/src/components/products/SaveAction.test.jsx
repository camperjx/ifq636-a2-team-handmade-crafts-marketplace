import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Simulate } from 'react-dom/test-utils';
import { MemoryRouter } from 'react-router-dom';
import SaveAction from './SaveAction';
import { saveProduct } from '../../api/savedProductApi';

jest.mock('../../context/AuthContext', () => ({ useAuth: () => ({ getRevision: () => 1 }) }));
jest.mock('../../api/savedProductApi', () => ({ saveProduct: jest.fn() }));
global.IS_REACT_ACT_ENVIRONMENT = true;
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
let container, root;
beforeEach(() => { jest.clearAllMocks(); container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); });
const render = () => act(async () => root.render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><SaveAction productId="a" /><SaveAction productId="b" /></MemoryRouter>));
const buttons = () => [...container.querySelectorAll('button')];

test('TC-F02 only the clicked button waits, and success appears after the server confirms', async () => {
  const call = deferred(); saveProduct.mockReturnValueOnce(call.promise);
  await render();
  act(() => Simulate.click(buttons()[0]));
  expect(buttons()[0].disabled).toBe(true); expect(buttons()[0].textContent).toBe('Saving…');
  expect(buttons()[1].disabled).toBe(false);
  expect(container.textContent).not.toContain('Product saved.');
  await act(async () => call.resolve({ productId: 'a' }));
  expect(container.textContent).toContain('Product saved.');
  expect(container.querySelector('a').getAttribute('href')).toBe('/saved-products');
  expect(buttons()[0].textContent).toBe('Save');
});
test('TC-F02 a rejected save never shows success', async () => {
  saveProduct.mockRejectedValueOnce({ response: { status: 404, data: { code: 'PRODUCT_NOT_FOUND' } } });
  await render();
  await act(async () => Simulate.click(buttons()[0]));
  expect(container.textContent).toContain('This product is no longer available.');
  expect(container.textContent).not.toContain('Product saved.');
});
test('TC-F02 an unconfirmed save says so instead of claiming nothing changed', async () => {
  saveProduct.mockRejectedValueOnce(new Error('Network Error'));
  await render();
  await act(async () => Simulate.click(buttons()[0]));
  expect(container.textContent).toContain('We could not confirm the save.');
  expect(container.textContent).not.toContain('Nothing changed');
});
