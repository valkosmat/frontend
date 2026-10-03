import { useEffect, useState } from 'react';
import { apiClient } from '../api/axios';

interface Notification {
    id: number;
    user_id: number;
    type: string;
    title: string;
    message: string;
    data: Record<string, any>;
    read_at: string | null;
    created_at: string;
}

interface NotificationsResponse {
    notifications: Notification[];
    unread_count: number;
}

const typeIcons: Record<string, string> = {
    order_created: '📝',
    order_paid: '💰',
    order_processing: '⚙️',
    order_completed: '✅',
    order_cancelled: '❌',
    new_message: '💬',
};

const typeColors: Record<string, string> = {
    order_created: '#007bff',
    order_paid: '#28a745',
    order_processing: '#17a2b8',
    order_completed: '#28a745',
    order_cancelled: '#dc3545',
    new_message: '#6c757d',
};

export function NotificationsPage() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchNotifications();
        fetchUnreadCount();
    }, []);

    const fetchNotifications = async () => {
        setLoading(true);
        try {
            const res = await apiClient.get('/api/v1/notifications?limit=50');
            setNotifications(res.data.notifications || []);
            setUnreadCount(res.data.unread_count || 0);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchUnreadCount = async () => {
        try {
            const res = await apiClient.get('/api/v1/notifications/unread-count');
            setUnreadCount(res.data.unread_count || 0);
        } catch (err) {
            console.error(err);
        }
    };

    const handleMarkAsRead = async (ids: number[]) => {
        try {
            await apiClient.post('/api/v1/notifications/read', { ids });
            setNotifications(prev => prev.map(n => ids.includes(n.id) ? { ...n, read_at: new Date().toISOString() } : n));
            setUnreadCount(Math.max(0, unreadCount - ids.filter(id => notifications.find(n => n.id === id && !n.read_at)).length));
        } catch (err) {
            console.error(err);
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            await apiClient.post('/api/v1/notifications/read-all');
            setNotifications(prev => prev.map(n => ({ ...n, read_at: new Date().toISOString() })));
            setUnreadCount(0);
        } catch (err) {
            console.error(err);
        }
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>Уведомления</h1>
                {unreadCount > 0 && (
                    <button
                        onClick={handleMarkAllAsRead}
                        style={{ padding: '8px 16px', background: '#28a745', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                    >
                        Отметить все как прочитанные ({unreadCount})
                    </button>
                )}
            </div>

            {loading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>Загрузка...</div>
            ) : notifications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#6c757d' }}>
                    Уведомлений нет
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {notifications.map(n => (
                        <div
                            key={n.id}
                            onClick={() => !n.read_at && handleMarkAsRead([n.id])}
                            style={{
                                display: 'flex',
                                gap: '16px',
                                padding: '16px',
                                background: n.read_at ? '#fff' : '#f8f9fa',
                                border: '1px solid #dee2e6',
                                borderRadius: '8px',
                                cursor: n.read_at ? 'default' : 'pointer',
                                transition: 'background 0.2s',
                                opacity: n.read_at ? 0.7 : 1,
                            }}
                        >
                            <div style={{ fontSize: '24px', marginTop: '2px' }}>
                                {typeIcons[n.type] || '🔔'}
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                                    <h3 style={{ margin: 0, fontSize: '16px', color: typeColors[n.type] || '#333' }}>
                                        {n.title}
                                    </h3>
                                    <span style={{ fontSize: '12px', color: '#6c757d' }}>{formatDate(n.created_at)}</span>
                                </div>
                                <p style={{ margin: 0, color: '#333', fontSize: '14px' }}>{n.message}</p>
                                {n.data?.order_id && (
                                    <a href={`/orders`} style={{ fontSize: '13px', color: '#007bff', textDecoration: 'none', marginTop: '8px', display: 'inline-block' }}>
                                        Перейти к заказу #{n.data.order_id}
                                    </a>
                                )}
                            </div>
                            {!n.read_at && (
                                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#007bff', marginTop: '4px', flexShrink: 0 }} />
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}