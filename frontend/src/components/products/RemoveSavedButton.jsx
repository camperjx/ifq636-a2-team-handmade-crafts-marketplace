import { removeSavedProduct } from '../../api/savedProductApi';
import useSavedProductMutation from '../../hooks/useSavedProductMutation';

function failureText(error) {
  if (error.uncertain) return ['We could not confirm the removal.', 'Removing again is safe.'];
  return ['We could not remove this product.', 'It is still in your list. Try again.'];
}

// The item leaves the list only after the server confirms the removal.
export default function RemoveSavedButton({ productId, onRemoved }) {
  const mutation = useSavedProductMutation();
  async function remove() {
    const result = await mutation.run(options => removeSavedProduct(productId, options));
    if (result.ok) onRemoved(productId);
  }
  const error = !mutation.pending && mutation.error && mutation.error.status !== 401 ? failureText(mutation.error) : null;
  return <div className="save-action">
    <button className="button secondary compact" type="button" disabled={mutation.pending} onClick={remove}>{mutation.pending ? 'Removing…' : 'Remove'}</button>
    {error && <p className="feedback error" role="alert"><strong>{error[0]}</strong> {error[1]}</p>}
  </div>;
}
