import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { apiClient } from '../api/axios';

interface Coach {
    user_id: number;
    first_name: string;
    last_name: string;
    avatar_url: string;
    bio: string;
    hourly_rate: number;
    specialties: string[];
    languages: string[];
    timezone: string;
    calendar_url: string;
}

interface Video {
    id: number;
    s3_key: string;
    status: string;
    duration_seconds: number;
    created_at: string;
}

interface OrderResponse {
    order: {
        id: number;
        student_id: number;
        coach_id: number;
        video_id: number;
        status: string;
        amount: number;
        payment_provider: string;
        created_at: string;
        updated_at: string;
    };
    payment_url: string;
}

export function CoachDetailPage() {
    const { id } = useParams<{ id: string }>();
    const [searchParams] = useSearchParams();
    const videoIdFromQuery = searchParams.get('video_id');
    const navigate = useNavigate();
    const [coach, setCoach] = useState<Coach | null>(null);
    const [videos, setVideos] = useState<Video[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showVideoSelect, setShowVideoSelect] = useState(false);
    const [selectedVideoId, setSelectedVideoId] = useState<string | null>(videoIdFromQuery);
    const [creatingOrder, setCreatingOrder] = useState(false);
    const [paymentUrl, setPaymentUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;

        apiClient.get(`/api/v1/coaches/${id}`)
            .then(res => setCoach(res.data))
            .catch(err => {
                if (err.response?.status === 404) {
                    setError('Тренер не найден');
                } else {
                    setError('Ошибка загрузки');
                }
            })
            .finally(() => setLoading(false));
    }, [id]);

    useEffect(() => {
        apiClient.get('/api/v1/videos')
            .then(res => {
                const available = (res.data.videos || []).filter((v: Video) => v.status === 'COMPLETED' || v.status === 'PENDING');
                setVideos(available);
            })
            .catch(() => {});
    }, []);

    const handleCreateOrder = async () => {
        if (!selectedVideoId || !id) return;
        setCreatingOrder(true);
        try {
            const res = await apiClient.post('/api/v1/orders', {
                coach_id: parseInt(id),
                video_id: parseInt(selectedVideoId),
            });
            setPaymentUrl(res.data.payment_url);
            setShowVideoSelect(false);
        } catch (err) {
            console.error(err);
            alert('Ошибка создания заказа: ' + (err.response?.data?.error || 'Unknown error'));
        } finally {
            setCreatingOrder(false);
        }
    };

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '50px' }}>Загрузка...</div>;
    }

    if (error || !coach) {
        return (
            <div style={{ maxWidth: '600px', margin: '50px auto', textAlign: 'center' }}>
                <h2>{error || 'Тренер не найден'}</h2>
                <Link to="/coaches" style={{ display: 'inline-block', marginTop: '16px', color: '#007bff' }}>
                    ← Назад к каталогу
                </Link>
            </div>
        );
    }

    return (
        <div style={{ maxWidth: '700px', margin: '0 auto' }}>
            <Link to="/coaches" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#007bff', textDecoration: 'none', marginBottom: '24px' }}>
                ← Назад к каталогу
            </Link>

            <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '12px', padding: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '24px', marginBottom: '24px' }}>
                    <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: '#007bff', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '36px', flexShrink: 0 }}>
                        {coach.first_name[0]}{coach.last_name[0]}
                    </div>
                    <div style={{ flex: 1 }}>
                        <h1 style={{ margin: '0 0 8px', fontSize: '28px' }}>{coach.first_name} {coach.last_name}</h1>
                        <div style={{ fontSize: '20px', fontWeight: '600', color: '#007bff', marginBottom: '12px' }}>
                            {coach.hourly_rate} ₽/час
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {coach.specialties.map(s => (
                                <span key={s} style={{ padding: '4px 12px', background: '#e7f1ff', color: '#007bff', borderRadius: '16px', fontSize: '13px' }}>{s}</span>
                            ))}
                        </div>
                    </div>
                </div>

                <div style={{ borderTop: '1px solid #dee2e6', paddingTop: '24px', marginBottom: '24px' }}>
                    <h3 style={{ margin: '0 0 12px', fontSize: '16px', color: '#495057' }}>О тренере</h3>
                    <p style={{ margin: 0, lineHeight: '1.6', color: '#333' }}>
                        {coach.bio || 'Описание не добавлено'}
                    </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                    <div>
                        <div style={{ fontSize: '12px', color: '#6c757d', textTransform: 'uppercase', marginBottom: '4px' }}>Языки</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {coach.languages.length > 0 ? (
                                coach.languages.map(l => (
                                    <span key={l} style={{ padding: '2px 10px', background: '#e9ecef', color: '#495057', borderRadius: '12px', fontSize: '13px' }}>{l}</span>
                                ))
                            ) : (
                                <span style={{ color: '#6c757d', fontSize: '13px' }}>Не указаны</span>
                            )}
                        </div>
                    </div>

                    <div>
                        <div style={{ fontSize: '12px', color: '#6c757d', textTransform: 'uppercase', marginBottom: '4px' }}>Часовой пояс</div>
                        <div style={{ fontSize: '14px', color: '#333' }}>{coach.timezone}</div>
                    </div>

                    {coach.calendar_url && (
                        <div>
                            <div style={{ fontSize: '12px', color: '#6c757d', textTransform: 'uppercase', marginBottom: '4px' }}>Календарь</div>
                            <a href={coach.calendar_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '14px', color: '#007bff', textDecoration: 'none' }}>
                                Открыть календарь
                            </a>
                        </div>
                    )}
                </div>

                {paymentUrl ? (
                    <div style={{ padding: '16px', background: '#e7f5e7', borderRadius: '8px', marginBottom: '16px' }}>
                        <p style={{ margin: '0 0 12px', color: '#1e7e34' }}>
                            <strong>Заказ создан!</strong> Перейдите по ссылке для оплаты:
                        </p>
                        <a href={paymentUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', padding: '12px 24px', background: '#28a745', color: '#fff', borderRadius: '8px', textDecoration: 'none', fontWeight: '600' }}>
                            Оплатить {coach.hourly_rate} ₽
                        </a>
                        <p style={{ margin: '12px 0 0', fontSize: '13px', color: '#6c757d' }}>
                            После оплаты заказ появится в разделе <a href="/orders" style={{ color: '#007bff' }}>Мои заказы</a>
                        </p>
                    </div>
                ) : (
                    <button
                        onClick={() => setShowVideoSelect(true)}
                        disabled={videos.length === 0 || creatingOrder}
                        style={{
                            width: '100%',
                            padding: '14px',
                            background: videos.length === 0 ? '#6c757d' : '#007bff',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '16px',
                            fontWeight: '600',
                            cursor: videos.length === 0 ? 'not-allowed' : 'pointer',
                        }}
                    >
                        {creatingOrder ? 'Создание заказа...' : videos.length === 0 ? 'Нет готовых видео для разбора' : 'Заказать разбор'}
                    </button>
                )}

                {showVideoSelect && (
                    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                        <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', width: '100%', maxWidth: '500px', maxHeight: '80vh', overflow: 'auto' }}>
                            <h2 style={{ margin: '0 0 20px' }}>Выберите видео для разбора</h2>
                            {videos.length === 0 ? (
                                <p style={{ color: '#6c757d', textAlign: 'center', padding: '40px' }}>
                                    У вас нет видео для заказа.<br />
                                    Сначала <a href="/upload" style={{ color: '#007bff' }}>загрузите видео</a> — оно будет доступно для заказа сразу после загрузки.
                                </p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
                                    {videos.map(video => (
                                        <label key={video.id} style={{
                                            display: 'flex', alignItems: 'center', gap: '12px',
                                            padding: '12px', border: '1px solid #dee2e6', borderRadius: '8px',
                                            cursor: 'pointer',
                                            background: selectedVideoId === String(video.id) ? '#e7f1ff' : '#fff',
                                            borderColor: selectedVideoId === String(video.id) ? '#007bff' : '#dee2e6',
                                        }}>
                                            <input
                                                type="radio"
                                                name="video"
                                                value={video.id}
                                                checked={selectedVideoId === String(video.id)}
                                                onChange={() => setSelectedVideoId(String(video.id))}
                                                style={{ transform: 'scale(1.2)' }}
                                            />
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontWeight: '500' }}>Видео #{video.id}</div>
                                                <div style={{ fontSize: '13px', color: '#6c757d' }}>
                                                    {new Date(video.created_at).toLocaleDateString('ru-RU')}
                                                    {video.duration_seconds > 0 && ` • ${Math.floor(video.duration_seconds / 60)} мин`}
                                                </div>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            )}
                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                                <button
                                    onClick={() => setShowVideoSelect(false)}
                                    style={{ padding: '10px 20px', background: '#fff', color: '#333', border: '1px solid #dee2e6', borderRadius: '6px', cursor: 'pointer' }}
                                >
                                    Отмена
                                </button>
                                <button
                                    onClick={handleCreateOrder}
                                    disabled={!selectedVideoId || creatingOrder}
                                    style={{ padding: '10px 20px', background: '#007bff', color: '#fff', border: 'none', borderRadius: '6px', cursor: selectedVideoId ? 'pointer' : 'not-allowed', opacity: selectedVideoId ? 1 : 0.6 }}
                                >
                                    {creatingOrder ? 'Создание...' : 'Создать заказ'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}