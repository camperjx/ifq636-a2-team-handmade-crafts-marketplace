
// // Shows one notification with 'Mark as read' and 'View request' //
import { Link } from 'react-router-dom';
import useOrderMutation from '../../hooks/useOrderMutation';
import { markNotificationRead } from '../../api/notificationApi';

export default function NotificationRow({ notification, onRead }) {
  const mutation = useOrderMutation();
  const read = Boolean(notification.readAt);
  const failed = !read && !mutation.pending && mutation.error;

  async function markRead() {
    const result = await mutation.run(options => markNotificationRead(notification.id, options));
    if (result.ok) onRead(result.value);
  }

  return <article className={read ? 'notification-row is-read' : 'notification-row'}>
    <div>
      <span className="notification-state">{read ? 'Read' : 'Unread'}</span>
      <h2>{notification.title}</h2>
      <p>{notification.message}</p>
      <p className="muted">{new Date(notification.createdAt).toLocaleString()}</p>
      {failed && <p className="feedback error" role="alert">We could not mark this as read. It is still unread.</p>}
    </div>
    <div className="actions">
      {!read && <button className="button secondary compact" disabled={mutation.pending} onClick={markRead}>
        {mutation.pending ? 'Marking…' : failed ? 'Retry' : 'Mark as read'}
      </button>}
      <Link to={`/orders/${notification.orderId}`}>View request</Link>
    </div>
  </article>;
}