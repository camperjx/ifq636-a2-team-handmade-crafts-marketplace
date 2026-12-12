import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { productFailure } from '../utils/productForm';

// One instance per button, so only the clicked control waits. Same revision and
// abort rules as useProductMutation. PUT and DELETE are idempotent, so an
// uncertain result can be retried safely.
export default function useSavedProductMutation() {
  const { getRevision } = useAuth();
  const writer = useRef(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => () => writer.current?.abort(), []);
  const run = useCallback(async operation => {
    if (writer.current) return { ok: false };
    const controller = new AbortController();
    writer.current = controller;
    const revision = getRevision();
    const current = () => !controller.signal.aborted && writer.current === controller && getRevision() === revision;
    setPending(true); setError(null);
    try {
      const value = await operation({ signal: controller.signal });
      return current() ? { ok: true, value } : { ok: false };
    } catch (failure) {
      if (current()) {
        const details = productFailure(failure, '');
        details.uncertain = details.uncertain || details.status >= 500;
        setError(details);
      }
      return { ok: false };
    } finally {
      if (current()) setPending(false);
      if (writer.current === controller) writer.current = null;
    }
  }, [getRevision]);
  return { run, pending, error };
}
