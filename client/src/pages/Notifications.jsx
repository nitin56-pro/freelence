import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/notifications')
      .then((response) => {
        if (active) setNotifications(response.data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load notifications');
      });
    return () => {
      active = false;
    };
  }, []);

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((current) => current.map((item) => item._id === id ? { ...item, readAt: new Date().toISOString() } : item));
    } catch {
      setError('Unable to update notification');
    }
  };

  return (
    <div className="app-muted min-h-screen py-10">
      <div className="mx-auto max-w-3xl px-4">
        <h1 className="text-3xl font-extrabold">Notifications</h1>
        {error && <p className="mt-3 text-sm text-[var(--color-danger)]" role="alert">{error}</p>}
        <div className="mt-6 space-y-3">
          {notifications.length === 0 ? (
            <div className="app-card p-8 text-center text-sm text-muted-market">No notifications yet.</div>
          ) : notifications.map((notification) => (
            <article key={notification._id} className={`app-card p-5 ${notification.readAt ? 'opacity-70' : ''}`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-bold">{notification.title}</p>
                  <p className="mt-1 text-sm text-muted-market">{notification.message}</p>
                  {notification.link && (
                    <Link to={notification.link} className="mt-3 inline-block text-sm font-bold text-[var(--color-primary)]">
                      View
                    </Link>
                  )}
                </div>
                {!notification.readAt && (
                  <button type="button" onClick={() => markRead(notification._id)} className="text-xs font-bold text-[var(--color-primary)]">
                    Mark read
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Notifications;
