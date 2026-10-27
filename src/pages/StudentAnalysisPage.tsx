import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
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

interface AnalysisOrder {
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
    coach_name: string;
    video_s3_key: string;
    video_duration: number;
    clips?: VideoClip[];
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

export function StudentAnalysisPage() {
    const { id } = useParams<{ id: string }>();
    const [order, setOrder] = useState<AnalysisOrder | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;

        apiClient.get(`/api/v1/orders/${id}/analysis`)
            .then(res => {
                const data = res.data;
                if (data.student_id !== parseInt(localStorage.getItem('user_id') || '0')) {
                    setError('Нет доступа к этому заказу');
                    return;
                }
                if (data.status !== 'COMPLETED') {
                    setError('Разбор еще не готов. Статус: ' + statusLabels[data.status] || data.status);
                    return;
                }
                setOrder(data);
            })
            .catch(err => {
                if (err.response?.status === 404) {
                    setError('Заказ не найден');
                } else {
                    setError('Ошибка загрузки');
                }
            })
            .finally(() => setLoading(false));
    }, [id]);

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    if (loading) {
        return <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center', padding: '50px' }}>Загрузка...</div>;
    }

    if (error || !order) {
        return (
            <div style={{ maxWidth: '600px', margin: '50px auto', textAlign: 'center' }}>
                <h2>{error || 'Разбор не найден'}</h2>
                <Link to="/orders" style={{ display: 'inline-block', marginTop: '16px', color: '#007bff' }}>
                    ← Назад к заказам
                </Link>
            </div>
        );
    }

    return (
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
            <Link to="/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#007bff', textDecoration: 'none', marginBottom: '24px' }}>
                ← Назад к заказам
            </Link>

            <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '12px', overflow: 'hidden' }}>
                {/* Header */}
                <div style={{ background: '#f8f9fa', borderBottom: '1px solid #dee2e6', padding: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                        <div>
                            <h1 style={{ margin: '0 0 8px', fontSize: '28px' }}>Разбор видео #{order.video_id}</h1>
                            <p style={{ margin: 0, color: '#6c757d', fontSize: '16px' }}>Тренер: {order.coach_name}</p>
                        </div>
                        <span style={{
                            padding: '8px 16px',
                            borderRadius: '16px',
                            fontSize: '13px',
                            fontWeight: '600',
                            background: statusColors[order.status] + '20',
                            color: statusColors[order.status],
                        }}>
                            {statusLabels[order.status] || order.status}
                        </span>
                    </div>
                    <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', fontSize: '14px', color: '#6c757d' }}>
                        <span>Заказ #{order.id}</span>
                        <span>Создан: {formatDate(order.created_at)}</span>
                        {order.completed_at && <span>Завершен: {formatDate(order.completed_at)}</span>}
                        <span>{order.amount} ₽</span>
                    </div>
                </div>

                <div style={{ padding: '24px' }}>
                    {/* Video Player Section */}
                    <div style={{ marginBottom: '32px' }}>
                        <h2 style={{ margin: '0 0 16px', fontSize: '20px' }}>Исходное видео</h2>
                        <div style={{ 
                            aspectRatio: '16/9', 
                            background: '#000', 
                            borderRadius: '8px', 
                            overflow: 'hidden',
                            maxWidth: '800px',
                        }}>
                            <video 
                                controls 
                                crossOrigin="anonymous"
                                style={{ width: '100%', height: '100%' }}
                                src={`http://localhost:9000/padel-video-bucket/${order.video_s3_key}`}
                                poster=""
                            >
                                Ваш браузер не поддерживает видео.
                            </video>
                        </div>
                        <p style={{ margin: '8px 0 0', fontSize: '13px', color: '#6c757d' }}>
                            Длительность: {formatDuration(order.video_duration)}
                        </p>
                    </div>

                    {/* Analysis Text */}
                    <div style={{ marginBottom: '32px' }}>
                        <h2 style={{ margin: '0 0 16px', fontSize: '20px' }}>Текст разбора</h2>
                        {order.analysis_text ? (
                            <div style={{ 
                                background: '#f8f9fa', 
                                border: '1px solid #dee2e6', 
                                borderRadius: '8px', 
                                padding: '20px',
                                whiteSpace: 'pre-wrap',
                                lineHeight: '1.7',
                                fontSize: '15px',
                                color: '#333',
                            }}>
                                {order.analysis_text}
                            </div>
                        ) : (
                            <div style={{ 
                                background: '#f8f9fa', 
                                border: '1px dashed #dee2e6', 
                                borderRadius: '8px', 
                                padding: '40px',
                                textAlign: 'center',
                                color: '#6c757d',
                            }}>
                                Текст разбора не добавлен
                            </div>
                        )}
                    </div>

                    {/* Analysis Video */}
                    {order.analysis_video_s3_key && (
                        <div style={{ marginBottom: '32px' }}>
                            <h2 style={{ margin: '0 0 16px', fontSize: '20px' }}>Видео-разбор тренера</h2>
                            <div style={{ 
                                aspectRatio: '16/9', 
                                background: '#000', 
                                borderRadius: '8px', 
                                overflow: 'hidden',
                                maxWidth: '800px',
                            }}>
                                <video 
                                    controls 
                                    crossOrigin="anonymous"
                                    style={{ width: '100%', height: '100%' }}
                                    src={`http://localhost:9000/padel-video-bucket/${order.analysis_video_s3_key}`}
                                >
                                    Ваш браузер не поддерживает видео.
                                </video>
                            </div>
                        </div>
                    )}

                    {/* Clips with per-clip comments */}
                    {order.clips && order.clips.length > 0 && (
                        <div style={{ marginBottom: '32px' }}>
                            <h2 style={{ margin: '0 0 16px', fontSize: '20px' }}>Разобранные моменты ({order.clips.length})</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                                {order.clips.map(clip => (
                                    <div key={clip.id} style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '8px', overflow: 'hidden' }}>
                                        <video
                                            controls
                                            crossOrigin="anonymous"
                                            src={`http://localhost:9000/padel-video-bucket/${clip.s3_key}`}
                                            style={{ width: '100%', height: '160px', background: '#000' }}
                                        />
                                        <div style={{ padding: '12px' }}>
                                            <div style={{ fontWeight: '600', fontSize: '14px' }}>Момент #{clip.id}</div>
                                            <div style={{ fontSize: '12px', color: '#6c757d', marginTop: '4px' }}>
                                                {formatDuration(clip.start_time_seconds)} — {formatDuration(clip.end_time_seconds)}
                                            </div>
                                            <ClipComments orderId={order.id} clipId={clip.id} clipSrc={`http://localhost:9000/padel-video-bucket/${clip.s3_key}`} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Order Info */}
                    <div style={{ 
                        background: '#f8f9fa', 
                        borderRadius: '8px', 
                        padding: '20px',
                        border: '1px solid #dee2e6',
                    }}>
                        <h3 style={{ margin: '0 0 16px', fontSize: '16px', borderBottom: '1px solid #dee2e6', paddingBottom: '12px' }}>Информация о заказе</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                            <div>
                                <div style={{ fontSize: '12px', color: '#6c757d', textTransform: 'uppercase' }}>Сумма</div>
                                <div style={{ fontSize: '20px', fontWeight: '700', color: '#007bff' }}>{order.amount} ₽</div>
                            </div>
                            <div>
                                <div style={{ fontSize: '12px', color: '#6c757d', textTransform: 'uppercase' }}>Дата заказа</div>
                                <div>{formatDate(order.created_at)}</div>
                            </div>
                            <div>
                                <div style={{ fontSize: '12px', color: '#6c757d', textTransform: 'uppercase' }}>Завершен</div>
                                <div>{order.completed_at ? formatDate(order.completed_at) : '—'}</div>
                            </div>
                            {order.payment_id && (
                                <div>
                                    <div style={{ fontSize: '12px', color: '#6c757d', textTransform: 'uppercase' }}>Payment ID</div>
                                    <div style={{ fontSize: '13px', fontFamily: 'monospace', wordBreak: 'break-all' }}>{order.payment_id}</div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}