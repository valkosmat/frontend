import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/axios';

interface Video {
    id: number;
    owner_id: number;
    s3_key: string;
    status: string;
    duration_seconds: number;
    created_at: string;
}

export const VideosPage: React.FC = () => {
    const navigate = useNavigate();
    const [videos, setVideos] = useState<Video[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchVideos();
    }, []);

    const fetchVideos = async () => {
        setLoading(true);
        setError('');
        try {
            const resp = await apiClient.get('/api/v1/videos');
            setVideos(resp.data.videos || []);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Не удалось загрузить список');
        } finally {
            setLoading(false);
        }
    };

    const statusColor = (status: string) => {
        switch (status) {
            case 'COMPLETED': return 'green';
            case 'ANALYZING': return 'orange';
            case 'FAILED': return 'red';
            default: return 'gray';
        }
    };

    if (loading) return <div style={{ textAlign: 'center', padding: '50px' }}>Загрузка...</div>;

    return (
        <div style={{ maxWidth: '800px', margin: '30px auto', fontFamily: 'sans-serif' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2>Мои видео</h2>
                <Link to="/upload" style={{ padding: '10px 20px', background: '#007bff', color: '#fff', textDecoration: 'none', borderRadius: '4px' }}>
                    + Загрузить видео
                </Link>
            </div>

            {error && <div style={{ color: 'red', marginBottom: '15px' }}>{error}</div>}

            {videos.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#666', padding: '40px' }}>
                    Видео пока нет. <Link to="/upload">Загрузите первое видео</Link>
                </div>
            ) : (
                <div style={{ display: 'grid', gap: '15px' }}>
                    {videos.map((v) => (
                        <div
                            key={v.id}
                            style={{
                                border: '1px solid #ddd',
                                borderRadius: '8px',
                                padding: '15px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                            }}
                        >
                            <div>
                                <div style={{ fontWeight: 'bold', fontSize: '16px' }}>Видео #{v.id}</div>
                                <div style={{ fontSize: '13px', color: '#666' }}>
                                    {new Date(v.created_at).toLocaleString()} · {v.s3_key.split('/').pop()}
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                <span
                                    style={{
                                        padding: '4px 10px',
                                        borderRadius: '12px',
                                        fontSize: '12px',
                                        fontWeight: 'bold',
                                        color: '#fff',
                                        background: statusColor(v.status),
                                    }}
                                >
                                    {v.status}
                                </span>
                                {v.status === 'COMPLETED' && (
                                    <Link
                                        to={`/videos/${v.id}/clips`}
                                        style={{
                                            padding: '8px 16px',
                                            background: '#28a745',
                                            color: '#fff',
                                            textDecoration: 'none',
                                            borderRadius: '4px',
                                            fontSize: '14px',
                                        }}
                                    >
                                        Клипы ({v.status === 'COMPLETED' ? 'посмотреть' : ''})
                                    </Link>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};