// Notifications inbox: loads on open and on Refresh, with loading, error and empty states //
import { useState } from 'react';
import { listNotifications } from '../api/notificationApi';
import { useAuth } from '../context/AuthContext';
import useOrderResource from '../hooks/useOrderResource';
import OrderSession from '../components/orders/OrderSession';
import NotificationRow from '../components/notifications/NotificationRow';
import '../components/notifications/notifications.css';

function NotificationList() {
  const { user } = useAuth();
  // Loads when the page opens //
  const resource = useOrderResource(listNotifications);
 
  const [readAt, setReadAt] = useState({});
  const onRead = notification => setReadAt(previous => ({ ...previous, [notification.id]: notification.readAt }));
  const rows = (resource.data || []).map(row => ({ ...row, readAt: row.readAt || readAt[row.id] || null }));

  return <section>
    <header className="product-toolbar workspace-header"><div><h1>Notifications</h1><p className="muted">Newest first. Select Refresh to check for new notifications.</p></div>
      <button className="button secondary" disabled={resource.loading} onClick={resource.reload}>Refresh</button></header>
    {resource.loading ? <div className="product-state" role="status">Loading notifications…</div>
      : resource.error ? <section className="product-state feedback error" role="alert"><h2>We could not load your notifications.</h2><button className="button secondary" onClick={resource.reload}>Retry</button></section>
      : rows.length ? <div className="notification-list">{rows.map(row => <NotificationRow key={row.id} notification={row} onRead={onRead} />)}</div>
      : <div className="product-state"><h2>No notifications yet.</h2><p className="muted">{user.role === 'seller' ? 'New requests for your products will appear here.' : 'Updates to your requests will appear here.'}</p></div>}
  </section>;
}

export default function Notifications() { return <OrderSession><NotificationList /></OrderSession>; }