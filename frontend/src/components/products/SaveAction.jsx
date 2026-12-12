import { useState } from 'react';
import { Link } from 'react-router-dom';
import { saveProduct } from '../../api/savedProductApi';
import useSavedProductMutation from '../../hooks/useSavedProductMutation';
import './save-action.css';

function failureText(error) {
  if (error.uncertain) return ['We could not confirm the save.', 'Saving again is safe.'];
  if (error.status === 404) return ['This product is no longer available.', 'It was not saved.'];
  return ['We could not save this product.', 'Nothing changed. Try again.'];
}

// C10_SaveAction (Buyer only). The button always reads Save: the public product
// data has no isSaved flag, and saving again is safe.
export default function SaveAction({ productId }) {
  const mutation = useSavedProductMutation();
  const [saved, setSaved] = useState(false);
  async function save() {
    setSaved(false);
    const result = await mutation.run(options => saveProduct(productId, options));
    if (result.ok) setSaved(true);
  }
  const error = !mutation.pending && mutation.error && mutation.error.status !== 401 ? failureText(mutation.error) : null;
  return <div className="save-action">
    <button className="button secondary compact" type="button" disabled={mutation.pending} onClick={save}>{mutation.pending ? 'Saving…' : 'Save'}</button>
    {saved && !mutation.pending && <p className="feedback success" role="status"><strong>Product saved.</strong> Find it in Saved products. <Link to="/saved-products">View saved products</Link></p>}
    {error && <p className="feedback error" role="alert"><strong>{error[0]}</strong> {error[1]}</p>}
  </div>;
}
