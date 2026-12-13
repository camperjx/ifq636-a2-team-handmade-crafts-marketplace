import { useEffect, useState } from 'react';
import FormField from '../FormField';
import { DEFAULT_CRITERIA, SORT_OPTIONS, normaliseSearch } from '../../utils/catalogueSearch';
import './catalogue.css';

// C09_CatalogueControls: Search and Clear act on the title keyword; Sort applies to the submitted keyword.
export default function CatalogueControls({ criteria, onChange, disabled = false }) {
  const [draft, setDraft] = useState(criteria.q);
  const [error, setError] = useState('');
  // Follow submitted changes made elsewhere, such as Clear in the no-results state.
  useEffect(() => { setDraft(criteria.q); }, [criteria.q]);
  function submit(event) {
    event.preventDefault();
    const checked = normaliseSearch(draft);
    if (!checked.ok) { setError(checked.error); return; }
    setError('');
    onChange({ ...criteria, q: checked.q });
  }
  function clear() {
    setDraft(''); setError('');
    onChange(DEFAULT_CRITERIA);
  }
  return <form className="catalogue-controls" role="search" aria-label="Search products" onSubmit={submit} noValidate>
    <FormField id="catalogue-search" name="q" type="search" label="Search product titles" value={draft} error={error}
      onChange={event => setDraft(event.target.value)} />
    <div className="actions catalogue-buttons">
      <button className="button compact" type="submit" disabled={disabled}>Search</button>
      <button className="button secondary compact" type="button" disabled={disabled} onClick={clear}>Clear</button>
    </div>
    <div className="field catalogue-sort">
      <label htmlFor="catalogue-sort">Sort</label>
      <select id="catalogue-sort" name="sort" value={criteria.sort} disabled={disabled}
        onChange={event => onChange({ ...criteria, sort: event.target.value })}>
        {SORT_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </div>
  </form>;
}
