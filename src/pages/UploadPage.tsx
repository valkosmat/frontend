import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { apiClient } from '../api/axios';

export const UploadPage: React.FC = () => {
    const navigate = useNavigate();
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState('');
    const [videoId, setVideoId] = useState<number | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setError('');
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setError('Выберите файл');
            return;
        }
        setUploading(true);
        setProgress(0);
        setError('');

        try {
            // 1. Получаем presigned URL
            const presignedResp = await apiClient.post('/api/v1/videos/presigned-url', {
                file_name: file.name,
                content_type: file.type || 'video/mp4',
            });
            const { video_id, presigned_url } = presignedResp.data;

            // 2. Загружаем файл в MinIO ПРЯМО через presigned URL (axios без baseURL)
            await axios.put(presigned_url, file, {
                headers: { 'Content-Type': file.type },
                onUploadProgress: (e) => {
                    if (e.total) {
                        setProgress(Math.round((e.loaded * 100) / e.total));
                    }
                },
            });

            // 3. Подтверждаем загрузку — запуск анализа
            await apiClient.post(`/api/v1/videos/${video_id}/complete`);

            setVideoId(video_id);
            setUploading(false);
            alert('Видео загружено! Анализ запущен. Обновите список через минуту.');
            navigate('/videos');
        } catch (err: any) {
            setUploading(false);
            setError(err.response?.data?.error || 'Ошибка загрузки');
        }
    };

    return (
        <div style={{ maxWidth: '600px', margin: '50px auto', fontFamily: 'sans-serif' }}>
            <h2>Загрузить видео</h2>
            {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <input
                    type="file"
                    accept="video/*"
                    onChange={handleFileChange}
                    disabled={uploading}
                    style={{ padding: '10px', fontSize: '16px' }}
                />
                {file && (
                    <div style={{ fontSize: '14px', color: '#666' }}>
                        {file.name} ({(file.size / 1024 / 1024).toFixed(1)} MB)
                    </div>
                )}
                {progress > 0 && (
                    <div style={{ background: '#eee', borderRadius: '4px', height: '8px' }}>
                        <div
                            style={{
                                background: '#007bff',
                                height: '100%',
                                width: `${progress}%`,
                                borderRadius: '4px',
                                transition: 'width 0.3s',
                            }}
                        />
                    </div>
                )}
                <button
                    onClick={handleUpload}
                    disabled={uploading || !file}
                    style={{
                        padding: '12px',
                        fontSize: '16px',
                        background: uploading ? '#ccc' : '#007bff',
                        color: '#fff',
                        border: 'none',
                        cursor: uploading ? 'not-allowed' : 'pointer',
                    }}
                >
                    {uploading ? `Загрузка... ${progress}%` : 'Загрузить и запустить анализ'}
                </button>
                {videoId && (
                    <p style={{ color: 'green' }}>Видео ID: {videoId} — анализ запущен</p>
                )}
            </div>
        </div>
    );
};