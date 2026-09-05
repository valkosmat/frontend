import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/axios';

interface Clip {
    id: number;
    parent_video_id: number;
    s3_key: string;
    start_time_seconds: number;
    end_time_seconds: number;
    clip_type: string;
    created_at: string;
}

export const ClipsPage: React.FC = () => {
    const { videoId } = useParams<{ videoId: string }>();
    const navigate = useNavigate();
    const [clips, setClips] = useState<Clip[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!videoId) return;
        fetchClips();
    }, [videoId]);

    const fetchClips = async () => {
        setLoading(true);
        setError('');
        try {
            const resp = await apiClient.get(`/api/v1/videos/${videoId}/clips`);
            setClips(resp.data.clips || []);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Не удалось загрузить клипы');
        } finally {
            setLoading(false);
        }
    };

    const formatTime = (sec: number) => {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const clipUrl = (s3Key: string) => `http://localhost:9000/padel-video-bucket/${s3Key}`;

    if (loading) return <div style={{ textAlign: 'center', padding: '50px' }}>Загрузка клипов...</div>;

    return (
        <div style={{ maxWidth: '900px', margin: '30px auto', fontFamily: 'sans-serif' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2>Клипы видео #{videoId}</h2>
                <Link to="/videos" style={{ color: '#007bff', textDecoration: 'none' }}>
                    ← Назад к списку
                </Link>
            </div>

            {error && <div style={{ color: 'red', marginBottom: '15px' }}>{error}</div>}

            {clips.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#666', padding: '40px' }}>
                    Клипов пока нет. Видео ещё обрабатывается или клипов не найдено.
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                    {clips.map((clip) => (
                        <div key={clip.id} style={{ border: '1px solid #ddd', borderRadius: '8px', overflow: 'hidden' }}>
                            <video
                                controls
                                src={clipUrl(clip.s3_key)}
                                style={{ width: '100%', height: '180px', background: '#000' }}
                            />
                            <div style={{ padding: '12px' }}>
                                <div style={{ fontWeight: 'bold', fontSize: '15px' }}>Клип #{clip.id}</div>
                                <div style={{ fontSize: '13px', color: '#666', marginTop: '4px' }}>
                                    {formatTime(clip.start_time_seconds)} — {formatTime(clip.end_time_seconds)}
                                    ({clip.end_time_seconds - clip.start_time_seconds} сек)
                                </div>
                                {clip.clip_type && (
                                    <span
                                        style={{
                                            display: 'inline-block',
                                            marginTop: '8px',
                                            padding: '2px 8px',
                                            background: '#e9ecef',
                                            borderRadius: '4px',
                                            fontSize: '11px',
                                            textTransform: 'uppercase',
                                        }}
                                    >
                                        {clip.clip_type}
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};