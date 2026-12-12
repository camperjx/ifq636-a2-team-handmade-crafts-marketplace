import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Simulate } from 'react-dom/test-utils';
import CatalogueControls from './CatalogueControls';
import { DEFAULT_CRITERIA } from '../../utils/catalogueSearch';

global.IS_REACT_ACT_ENVIRONMENT = true;
let container, root;
beforeEach(() => { container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); });
const render = props => act(async () => root.render(<CatalogueControls criteria={DEFAULT_CRITERIA} onChange={jest.fn()} {...props} />));
const input = () => container.querySelector('input[name="q"]');
const type = value => act(() => Simulate.change(input(), { target: { value } }));
const button = label => [...container.querySelectorAll('button')].find(node => node.textContent === label);

test('TC-F01 Search submits the trimmed keyword once and keeps the sort', async () => {
  const onChange = jest.fn();
  await render({ criteria: { q: '', sort: 'price_asc' }, onChange });
  type('  mug ');
  act(() => Simulate.submit(container.querySelector('form')));
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledWith({ q: 'mug', sort: 'price_asc' });
});
test('TC-F01 an over-long keyword is kept, marked invalid and not sent', async () => {
  const onChange = jest.fn();
  await render({ onChange });
  type('m'.repeat(101));
  act(() => Simulate.submit(container.querySelector('form')));
  expect(onChange).not.toHaveBeenCalled();
  expect(input().getAttribute('aria-invalid')).toBe('true');
  expect(container.textContent).toContain('Use at most 100 characters.');
});
test('TC-F01 Clear resets the keyword and sort', async () => {
  const onChange = jest.fn();
  await render({ criteria: { q: 'mug', sort: 'price_asc' }, onChange });
  act(() => Simulate.click(button('Clear')));
  expect(onChange).toHaveBeenCalledWith(DEFAULT_CRITERIA);
  expect(input().value).toBe('');
});
test('TC-F01 changing Sort applies it to the submitted keyword, not the draft', async () => {
  const onChange = jest.fn();
  await render({ criteria: { q: 'mug', sort: 'newest' }, onChange });
  type('bowl');
  act(() => Simulate.change(container.querySelector('select'), { target: { value: 'price_asc' } }));
  expect(onChange).toHaveBeenCalledWith({ q: 'mug', sort: 'price_asc' });
});
