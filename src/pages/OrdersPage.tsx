import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/axios';

interface Order {
    id: number;
    student_id: number;
    coach_id: number;
    video_id: number;
    status: string;
    amount: number;
    payment_id: string;
    payment_provider: string;
    created_at: string;
    updated_at: string;
}

interface Coach {
    user_id: number;
    first_name: string;
    last_name: string;
}

const statusLabels: Record<string, string> = {
    'DRAFT': 'Черновик',
    'PENDING_PAYMENT': 'Ожидает оплату',
    'PAID': 'Оплачен',
    'PROCESSING': 'В обработке',
    'COMPLETED': 'Завершен',
    'CANCELLED': 'Отменен',
    'REFUNDED': 'Возвращен',
};

const statusColors: Record<string, string> = {
    'DRAFT': '#6c757d',
    'PENDING_PAYMENT': '#ffc107',
    'PAID': '#28a745',
    'PROCESSING': '#17a2b8',
    'COMPLETED': '#28a745',
    'CANCELLED': '#dc3545',
    'REFUNDED': '#6c757d',
};

export function OrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [coaches, setCoaches] = useState<Record<number, Coach>>({});
    const [simulating, setSimulating] = useState<number | null>(null);

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const [ordersRes, coachesRes] = await Promise.all([
                apiClient.get('/api/v1/orders'),
                apiClient.get('/api/v1/coaches?limit=100'),
            ]);
            setOrders(ordersRes.data.orders || []);
            const coachMap: Record<number, Coach> = {};
            (coachesRes.data.coaches || []).forEach((c: Coach) => {
                coachMap[c.user_id] = c;
            });
            setCoaches(coachMap);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const simulatePayment = async (orderId: number) => {
        setSimulating(orderId);
        try {
            await apiClient.post('/api/v1/webhooks/yookassa-test', {
                event: 'payment.succeeded',
                object: {
                    id: `test-payment-${orderId}`,
                    status: 'succeeded',
                    amount: { value: orders.find(o => o.id === orderId)?.amount || 0, currency: 'RUB' },
                    description: `Test payment for order ${orderId}`,
                    metadata: { order_id: String(orderId) },
                },
            });
            fetchOrders();
        } catch (err) {
            console.error(err);
            alert('Ошибка симуляции оплаты');
        } finally {
            setSimulating(null);
        }
    };

    const getStatusLabel = (status: string) => statusLabels[status] || status;
    const getStatusColor = (status: string) => statusColors[status] || '#6c757d';

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <h1>Мои заказы</h1>

            {loading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>Загрузка...</div>
            ) : orders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#6c757d' }}>
                    У вас пока нет заказов
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {orders.map(order => {
                        const coach = coaches[order.coach_id];
                        return (
                            <div key={order.id} style={{ border: '1px solid #dee2e6', borderRadius: '8px', padding: '20px', background: '#fff' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                                    <div>
                                        <h3 style={{ margin: '0 0 4px', fontSize: '18px' }}>
                                            Заказ #{order.id}
                                        </h3>
                                        <p style={{ margin: 0, color: '#6c757d', fontSize: '14px' }}>
                                            Видео #{order.video_id} • {new Date(order.created_at).toLocaleDateString('ru-RU')}
                                        </p>
                                    </div>
                                    <span style={{
                                        padding: '4px 12px',
                                        borderRadius: '12px',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        background: getStatusColor(order.status) + '20',
                                        color: getStatusColor(order.status),
                                    }}>
                                        {getStatusLabel(order.status)}
                                    </span>
                                </div>

                                {coach && (
                                    <div style={{ marginBottom: '12px', padding: '12px', background: '#f8f9fa', borderRadius: '6px' }}>
                                        <strong>Тренер:</strong> {coach.first_name} {coach.last_name}
                                    </div>
                                )}

                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div style={{ fontSize: '20px', fontWeight: '700', color: '#007bff' }}>
                                        {order.amount} ₽
                                    </div>
                                    <div style={{ fontSize: '13px', color: '#6c757d' }}>
                                        Статус платежа: {order.payment_id ? 'Оплачен' : 'Не оплачен'}
                                    </div>
                                </div>

                                {order.status === 'PENDING_PAYMENT' && (
                                    <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                                        <button
                                            onClick={() => simulatePayment(order.id)}
                                            disabled={simulating === order.id}
                                            style={{
                                                marginTop: '12px',
                                                padding: '10px 20px',
                                                background: simulating === order.id ? '#6c757d' : '#28a745',
                                                color: '#fff',
                                                border: 'none',
                                                borderRadius: '6px',
                                                cursor: simulating === order.id ? 'not-allowed' : 'pointer',
                                                fontWeight: '600',
                                            }}
                                        >
                                            {simulating === order.id ? 'Оплата...' : 'Оплатить (тест)'}
                                        </button>
                                    </div>
                                )}
                                {order.status === 'COMPLETED' && (
                                    <Link to={`/orders/${order.id}/analysis`} style={{ marginTop: '12px', display: 'inline-block' }}>
                                        <button
                                            style={{
                                                marginTop: '12px',
                                                padding: '10px 20px',
                                                background: '#17a2b8',
                                                color: '#fff',
                                                border: 'none',
                                                borderRadius: '6px',
                                                cursor: 'pointer',
                                                fontWeight: '600',
                                            }}
                                        >
                                            Посмотреть разбор
                                        </button>
                                    </Link>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}