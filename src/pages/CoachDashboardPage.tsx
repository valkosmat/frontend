import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/axios';
import { ClipComments } from '../components/ClipComments';

interface VideoClip {
    id: number;
    parent_video_id: number;
    s3_key: string;
    start_time_seconds: number;
    end_time_seconds: number;
    clip_type: string;
    created_at: string;
}

interface CoachOrder {
    id: number;
    student_id: number;
    coach_id: number;
    video_id: number;
    status: string;
    amount: number;
    payment_id: string;
    payment_provider: string;
    analysis_text: string;
    analysis_video_s3_key: string;
    completed_at: string | null;
    created_at: string;
    updated_at: string;
    student_name: string;
    student_email: string;
    video_s3_key: string;
    video_duration: number;
    clips?: VideoClip[];
}

const bucketUrl = (s3Key: string) => `http://localhost:9000/padel-video-bucket/${s3Key}`;

interface CoachOrdersResponse {
    orders: CoachOrder[];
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

const allowedTransitions: Record<string, string[]> = {
    'PAID': ['PROCESSING', 'CANCELLED'],
    'PROCESSING': ['COMPLETED', 'CANCELLED'],
    'COMPLETED': [],
    'CANCELLED': [],
};

export function CoachDashboardPage() {
    const navigate = useNavigate();
    const [orders, setOrders] = useState<CoachOrder[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'all' | 'paid' | 'processing' | 'completed'>('all');
    const [selectedOrder, setSelectedOrder] = useState<CoachOrder | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [analysisText, setAnalysisText] = useState('');
    const [analysisVideoKey, setAnalysisVideoKey] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const clipVideoRefs = useRef<Record<number, HTMLVideoElement | null>>({});

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const res = await apiClient.get('/api/v1/coach/orders');
            setOrders(res.data.orders || []);
        } catch (err) {
            console.error(err);
            setError('Ошибка загрузки заказов');
        } finally {
            setLoading(false);
        }
    };

    const filteredOrders = orders.filter(o => {
        if (activeTab === 'all') return true;
        if (activeTab === 'paid') return o.status === 'PAID';
        if (activeTab === 'processing') return o.status === 'PROCESSING';
        if (activeTab === 'completed') return o.status === 'COMPLETED';
        return true;
    });

    const handleStatusChange = async (orderId: number, newStatus: string) => {
        try {
            await apiClient.patch(`/api/v1/coach/orders/${orderId}/status`, { status: newStatus });
            setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
            if (selectedOrder?.id === orderId) {
                setSelectedOrder(prev => prev ? { ...prev, status: newStatus } : null);
            }
        } catch (err) {
            console.error(err);
            alert('Ошибка изменения статуса');
        }
    };

    const handleUploadAnalysis = async (orderId: number) => {
        if (!analysisText.trim()) {
            alert('Введите текст разбора');
            return;
        }
        setSaving(true);
        try {
            await apiClient.post(`/api/v1/coach/orders/${orderId}/analysis`, {
                analysis_text: analysisText,
                analysis_video_s3_key: analysisVideoKey || undefined,
            });
            alert('Разбор успешно загружен!');
            setSelectedOrder(null);
            setAnalysisText('');
            setAnalysisVideoKey('');
            fetchOrders();
        } catch (err) {
            console.error(err);
            alert('Ошибка загрузки разбора');
        } finally {
            setSaving(false);
        }
    };

    const openOrder = async (order: CoachOrder) => {
        setSelectedOrder(order);
        setAnalysisText(order.analysis_text || '');
        setAnalysisVideoKey(order.analysis_video_s3_key || '');
        setDetailLoading(true);
        try {
            const res = await apiClient.get(`/api/v1/coach/orders/${order.id}`);
            setSelectedOrder(res.data);
            setAnalysisText(res.data.analysis_text || '');
            setAnalysisVideoKey(res.data.analysis_video_s3_key || '');
        } catch (err) {
            console.error(err);
        } finally {
            setDetailLoading(false);
        }
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    const formatDuration = (seconds: number) => {
        if (!seconds || seconds <= 0) return '—';
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    if (loading) {
        return <div style={{ padding: '40px', textAlign: 'center' }}>Загрузка...</div>;
    }

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <h1>Coach Dashboard</h1>

            {error && <div style={{ padding: '12px', background: '#f8d7da', color: '#721c24', borderRadius: '6px', marginBottom: '16px' }}>{error}</div>}

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '1px solid #dee2e6', paddingBottom: '8px' }}>
                {(['all', 'paid', 'processing', 'completed'] as const).map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        style={{
                            padding: '8px 16px',
                            background: activeTab === tab ? '#007bff' : '#fff',
                            color: activeTab === tab ? '#fff' : '#333',
                            border: '1px solid #dee2e6',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: activeTab === tab ? '600' : '400',
                        }}
                    >
                        {tab === 'all' ? 'Все' : tab === 'paid' ? 'Оплаченные' : tab === 'processing' ? 'В работе' : 'Завершенные'}
                        <span style={{ marginLeft: '8px', background: activeTab === tab ? 'rgba(255,255,255,0.2)' : '#e9ecef', padding: '2px 8px', borderRadius: '10px', fontSize: '12px' }}>
                            {orders.filter(o => tab === 'all' ? true : tab === 'paid' ? o.status === 'PAID' : tab === 'processing' ? o.status === 'PROCESSING' : o.status === 'COMPLETED').length}
                        </span>
                    </button>
                ))}
            </div>

            {selectedOrder ? (
                <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '12px', padding: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                        <button onClick={() => setSelectedOrder(null)} style={{ background: 'none', border: 'none', color: '#007bff', cursor: 'pointer', fontSize: '14px' }}>
                            ← Назад к списку
                        </button>
                        <h2 style={{ margin: 0 }}>Заказ #{selectedOrder.id}</h2>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '24px' }}>
                        <div>
                            {/* Video Info */}
                            <div style={{ marginBottom: '24px', padding: '16px', background: '#f8f9fa', borderRadius: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '12px' }}>
                                    <h3 style={{ margin: 0, fontSize: '16px' }}>Видео студента</h3>
                                    <span style={{ fontSize: '13px', color: '#6c757d' }}>Длительность: {formatDuration(selectedOrder.video_duration)}</span>
                                </div>
                                <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#6c757d' }}>
                                    {selectedOrder.student_name} · {selectedOrder.student_email}
                                </p>
                                {selectedOrder.video_s3_key ? (
                                    <div style={{ aspectRatio: '16/9', background: '#000', borderRadius: '8px', overflow: 'hidden', maxWidth: '640px' }}>
                                        <video
                                            controls
                                            crossOrigin="anonymous"
                                            style={{ width: '100%', height: '100%' }}
                                            src={bucketUrl(selectedOrder.video_s3_key)}
                                        >
                                            Ваш браузер не поддерживает видео.
                                        </video>
                                    </div>
                                ) : (
                                    <div style={{ padding: '24px', background: '#fff', border: '1px dashed #ced4da', borderRadius: '8px', textAlign: 'center', color: '#6c757d', fontSize: '14px' }}>
                                        {detailLoading ? 'Загрузка видео...' : 'Видео недоступно'}
                                    </div>
                                )}
                            </div>

                            {/* Clips */}
                            {selectedOrder.clips && selectedOrder.clips.length > 0 && (
                                <div style={{ marginBottom: '24px', padding: '16px', background: '#f8f9fa', borderRadius: '8px' }}>
                                    <h3 style={{ margin: '0 0 12px', fontSize: '16px' }}>Нарезанные клипы ({selectedOrder.clips.length})</h3>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
                                        {selectedOrder.clips.map(clip => (
                                            <div key={clip.id} style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '8px', overflow: 'hidden' }}>
                                                <video
                                                    controls
                                                    crossOrigin="anonymous"
                                                    ref={el => { clipVideoRefs.current[clip.id] = el; }}
                                                    src={bucketUrl(clip.s3_key)}
                                                    style={{ width: '100%', height: '150px', background: '#000' }}
                                                />
                                                <div style={{ padding: '10px 12px' }}>
                                                    <div style={{ fontWeight: '600', fontSize: '14px' }}>Клип #{clip.id}</div>
                                                    <div style={{ fontSize: '12px', color: '#6c757d', marginTop: '4px' }}>
                                                        {formatDuration(clip.start_time_seconds)} — {formatDuration(clip.end_time_seconds)}
                                                        {' '}({clip.end_time_seconds - clip.start_time_seconds} сек)
                                                    </div>
                                                    {clip.clip_type && (
                                                        <span style={{ display: 'inline-block', marginTop: '8px', padding: '2px 8px', background: '#e9ecef', borderRadius: '4px', fontSize: '11px', textTransform: 'uppercase' }}>
                                                            {clip.clip_type}
                                                        </span>
                                                    )}
                                                    <ClipComments
                                                        orderId={selectedOrder.id}
                                                        clipId={clip.id}
                                                        editable
                                                        clipSrc={bucketUrl(clip.s3_key)}
                                                        getVideo={() => clipVideoRefs.current[clip.id] ?? null}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Status */}
                            <div style={{ marginBottom: '24px', padding: '16px', background: '#f8f9fa', borderRadius: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                    <h3 style={{ margin: 0, fontSize: '16px' }}>Статус заказа</h3>
                                    <span style={{
                                        padding: '6px 14px',
                                        borderRadius: '16px',
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        background: statusColors[selectedOrder.status] + '20',
                                        color: statusColors[selectedOrder.status],
                                    }}>
                                        {statusLabels[selectedOrder.status] || selectedOrder.status}
                                    </span>
                                </div>

                                {allowedTransitions[selectedOrder.status]?.length > 0 && (
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        {allowedTransitions[selectedOrder.status].map(status => (
                                            <button
                                                key={status}
                                                onClick={() => handleStatusChange(selectedOrder.id, status)}
                                                style={{
                                                    padding: '8px 16px',
                                                    background: status === 'COMPLETED' ? '#28a745' : status === 'PROCESSING' ? '#17a2b8' : '#dc3545',
                                                    color: '#fff',
                                                    border: 'none',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer',
                                                    fontWeight: '500',
                                                }}
                                            >
                                                {status === 'PROCESSING' ? 'Начать разбор' : status === 'COMPLETED' ? 'Завершить' : 'Отменить'}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {selectedOrder.status === 'COMPLETED' && selectedOrder.completed_at && (
                                    <p style={{ margin: '12px 0 0', fontSize: '13px', color: '#6c757d' }}>
                                        Завершен: {formatDate(selectedOrder.completed_at)}
                                    </p>
                                )}
                            </div>

                            {/* Analysis Upload / View */}
                            <div style={{ padding: '16px', background: '#f8f9fa', borderRadius: '8px' }}>
                                <h3 style={{ margin: '0 0 16px', fontSize: '16px' }}>
                                    {selectedOrder.analysis_text ? 'Редактировать разбор' : 'Загрузить разбор'}
                                </h3>

                                <div style={{ marginBottom: '16px' }}>
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '500' }}>Текст разбора</label>
                                    <textarea
                                        value={analysisText}
                                        onChange={e => setAnalysisText(e.target.value)}
                                        rows={8}
                                        style={{ width: '100%', padding: '12px', border: '1px solid #ced4da', borderRadius: '6px', fontFamily: 'inherit', fontSize: '14px', resize: 'vertical' }}
                                        placeholder="Опишите ключевые моменты, ошибки, рекомендации..."
                                    />
                                </div>

                                <div style={{ marginBottom: '16px' }}>
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '500' }}>S3 ключ видео-разбора (опционально)</label>
                                    <input
                                        type="text"
                                        value={analysisVideoKey}
                                        onChange={e => setAnalysisVideoKey(e.target.value)}
                                        style={{ width: '100%', padding: '10px', border: '1px solid #ced4da', borderRadius: '6px', fontSize: '14px' }}
                                        placeholder="uploads/analysis/order_X_coach_Y.mp4"
                                    />
                                </div>

                                <button
                                    onClick={() => handleUploadAnalysis(selectedOrder.id)}
                                    disabled={saving || !analysisText.trim()}
                                    style={{
                                        padding: '12px 24px',
                                        background: saving ? '#6c757d' : '#28a745',
                                        color: '#fff',
                                        border: 'none',
                                        borderRadius: '6px',
                                        cursor: saving ? 'not-allowed' : 'pointer',
                                        fontWeight: '600',
                                        fontSize: '14px',
                                    }}
                                >
                                    {saving ? 'Сохранение...' : selectedOrder.analysis_text ? 'Обновить разбор' : 'Сохранить разбор'}
                                </button>
                            </div>
                        </div>

                        {/* Sidebar - Order Info */}
                        <div style={{ background: '#f8f9fa', borderRadius: '8px', padding: '20px', height: 'fit-content' }}>
                            <h3 style={{ margin: '0 0 16px', fontSize: '16px', borderBottom: '1px solid #dee2e6', paddingBottom: '12px' }}>Информация</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                <div>
                                    <div style={{ fontSize: '12px', color: '#6c757d', textTransform: 'uppercase' }}>Сумма</div>
                                    <div style={{ fontSize: '20px', fontWeight: '700', color: '#007bff' }}>{selectedOrder.amount} ₽</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '12px', color: '#6c757d', textTransform: 'uppercase' }}>Дата создания</div>
                                    <div>{formatDate(selectedOrder.created_at)}</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '12px', color: '#6c757d', textTransform: 'uppercase' }}>Обновлен</div>
                                    <div>{formatDate(selectedOrder.updated_at)}</div>
                                </div>
                                {selectedOrder.payment_id && (
                                    <div>
                                        <div style={{ fontSize: '12px', color: '#6c757d', textTransform: 'uppercase' }}>Payment ID</div>
                                        <div style={{ fontSize: '13px', fontFamily: 'monospace', wordBreak: 'break-all' }}>{selectedOrder.payment_id}</div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '12px', overflow: 'hidden' }}>
                    {filteredOrders.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#6c757d' }}>
                            {activeTab === 'all' ? 'Заказов пока нет' : `Нет заказов со статусом "${statusLabels[activeTab === 'paid' ? 'PAID' : activeTab === 'processing' ? 'PROCESSING' : 'COMPLETED']}"`}
                        </div>
                    ) : (
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ background: '#f8f9fa', borderBottom: '1px solid #dee2e6' }}>
                                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', color: '#6c757d', fontWeight: '600' }}>ID</th>
                                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', color: '#6c757d', fontWeight: '600' }}>Студент</th>
                                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', color: '#6c757d', fontWeight: '600' }}>Видео</th>
                                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', color: '#6c757d', fontWeight: '600' }}>Статус</th>
                                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', color: '#6c757d', fontWeight: '600' }}>Сумма</th>
                                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', color: '#6c757d', fontWeight: '600' }}>Дата</th>
                                    <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '13px', color: '#6c757d', fontWeight: '600' }}>Действия</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredOrders.map(order => (
                                    <tr key={order.id} style={{ borderBottom: '1px solid #dee2e6', cursor: 'pointer' }} onClick={() => openOrder(order)}>
                                        <td style={{ padding: '16px', fontWeight: '500' }}>#{order.id}</td>
                                        <td style={{ padding: '16px' }}>
                                            <div style={{ fontWeight: '500' }}>{order.student_name}</div>
                                            <div style={{ fontSize: '12px', color: '#6c757d' }}>{order.student_email}</div>
                                        </td>
                                        <td style={{ padding: '16px' }}>
                                            <div>Видео #{order.video_id}</div>
                                            <div style={{ fontSize: '12px', color: '#6c757d' }}>{formatDuration(order.video_duration)}</div>
                                        </td>
                                        <td style={{ padding: '16px' }}>
                                            <span style={{
                                                padding: '4px 10px',
                                                borderRadius: '12px',
                                                fontSize: '12px',
                                                fontWeight: '600',
                                                background: statusColors[order.status] + '20',
                                                color: statusColors[order.status],
                                            }}>
                                                {statusLabels[order.status] || order.status}
                                            </span>
                                        </td>
                                        <td style={{ padding: '16px', fontWeight: '500', color: '#007bff' }}>{order.amount} ₽</td>
                                        <td style={{ padding: '16px', color: '#6c757d', fontSize: '13px' }}>{formatDate(order.created_at)}</td>
                                        <td style={{ padding: '16px', textAlign: 'right' }}>
                                            <button
                                                onClick={e => { e.stopPropagation(); openOrder(order); }}
                                                style={{ padding: '6px 12px', background: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' }}
                                            >
                                                Открыть
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}
        </div>
    );
}