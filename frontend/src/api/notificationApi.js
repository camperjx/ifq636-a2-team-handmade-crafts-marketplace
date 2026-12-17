// Notification API call functions //
import api from '../axiosConfig';

export const listNotifications = async (options = {}) => (await api.get('/api/notifications', options)).data.notifications;
export const markNotificationRead = async (id, options = {}) =>
  (await api.patch(`/api/notifications/${encodeURIComponent(id)}/read`, {}, options)).data.notification;