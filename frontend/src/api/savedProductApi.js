import api from '../axiosConfig';

const path = productId => `/api/saved-products/${encodeURIComponent(productId)}`;

// The Buyer comes from the session token; no user ID is ever sent.
export const saveProduct = async (productId, options = {}) => (await api.put(path(productId), {}, options)).data.item;
export const removeSavedProduct = async (productId, options = {}) => { await api.delete(path(productId), options); };
export const listSavedProducts = async (options = {}) => (await api.get('/api/saved-products', options)).data.items;
