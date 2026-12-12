import { normaliseSearch, SORT_OPTIONS } from './catalogueSearch';

test('TC-F01 trims the keyword and counts Unicode code points', () => {
  expect(normaliseSearch('  Mug ')).toEqual({ ok: true, q: 'Mug', error: '' });
  expect(normaliseSearch('😀'.repeat(100)).ok).toBe(true);
  expect(normaliseSearch('😀'.repeat(101))).toMatchObject({ ok: false, error: 'Use at most 100 characters.' });
  expect(normaliseSearch(undefined).q).toBe('');
});
test('TC-F01 offers exactly the two supported sorts', () => {
  expect(SORT_OPTIONS.map(option => option.value)).toEqual(['newest', 'price_asc']);
});
