import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { useParams } from 'react-router-dom';
import { apiClient } from '../api/axios';
import { getApiError } from '../api/errors';
import { CoachApplicationForm } from '../components/CoachApplicationForm';
import type { CoachApplicationPayload } from '../components/CoachApplicationForm';

interface CoachDocument {
    id: number;
    file_name: string;
    content_type: string;
    size_bytes: number;
    confirmed_at?: string;
    created_at: string;
}

interface PublicApplication {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    city: string;
    experience_years: number;
    bio: string;
    motivation: string;
    specialties: string[];
    languages: string[];
    timezone: string;
    hourly_rate: number;
    status: string;
    rejection_reason?: string;
    invite_email?: string;
    invite_expires_at?: string;
    created_at: string;
    reviewed_at?: string;
    accepted_at?: string;
    documents: CoachDocument[];
}

const STATUS_LABELS: Record<string, string> = {
    PENDING: 'На рассмотрении',
    APPROVED: 'Одобрена',
    REJECTED: 'Отклонена',
    WITHDRAWN: 'Отозвана',
    ACCEPTED: 'Принята',
};

const STATUS_COLORS: Record<string, string> = {
    PENDING: '#856404',
    APPROVED: '#0f5132',
    REJECTED: '#842029',
    WITHDRAWN: '#6c757d',
    ACCEPTED: '#0f5132',
};

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_BYTES = 10 * 1024 * 1024;

export function CoachApplicationStatusPage() {
    const { token = '' } = useParams();
    const [app, setApp] = useState<PublicApplication | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [uploadError, setUploadError] = useState('');
    const [uploading, setUploading] = useState(false);
    const [editing, setEditing] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [notice, setNotice] = useState('');

    const load = useCallback(async () => {
        if (!token) {
            setError('Ссылка не содержит токен заявки');
            setLoading(false);
            return;
        }
        try {
            const response = await apiClient.get(`/api/v1/coach-applications/${token}`);
            setApp(response.data);
            setError('');
        } catch (err) {
            const info = getApiError(err);
            setError(info.status === 404 ? 'Заявка не найдена. Проверьте ссылку.' : 'Не удалось загрузить заявку');
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        load();
    }, [load]);

    const upload = async (file: File) => {
        if (!app) return;
        setUploadError('');
        if (!ALLOWED_TYPES.includes(file.type)) {
            setUploadError('Допустимы только PDF, JPG или PNG');
            return;
        }
        if (file.size > MAX_BYTES) {
            setUploadError('Файл больше 10 МБ');
            return;
        }
        setUploading(true);
        try {
            const presign = await apiClient.post(`/api/v1/coach-applications/${token}/documents/presign`, {
                file_name: file.name,
                content_type: file.type,
                size_bytes: file.size,
            });
            const uploadResponse = await fetch(presign.data.upload_url, {
                method: 'PUT',
                headers: { 'Content-Type': file.type },
                body: file,
            });
            if (!uploadResponse.ok) throw new Error('upload failed');
            await apiClient.post(`/api/v1/coach-applications/${token}/documents/confirm`, {
                document_id: presign.data.document_id,
            });
            await load();
        } catch (err) {
            const info = getApiError(err);
            setUploadError(info.message || info.code || 'Не удалось загрузить документ');
        } finally {
            setUploading(false);
        }
    };

    const withdraw = async () => {
        if (!window.confirm('Отозвать заявку? Документы будут удалены.')) return;
        try {
            await apiClient.post(`/api/v1/coach-applications/${token}/withdraw`);
            setNotice('Заявка отозвана.');
            await load();
        } catch (err) {
            const info = getApiError(err);
            setUploadError(info.message || 'Не удалось отозвать заявку');
        }
    };

    const reapply = async (payload: CoachApplicationPayload) => {
        setSubmitting(true);
        try {
            await apiClient.post(`/api/v1/coach-applications/${token}/reapply`, payload);
            setEditing(false);
            setNotice('Заявка отправлена повторно.');
            await load();
        } catch (err) {
            const info = getApiError(err);
            setUploadError(info.message || info.code || 'Не удалось отправить заявку');
        } finally {
            setSubmitting(false);
        }
    };

    const copyLink = async () => {
        await navigator.clipboard.writeText(window.location.href);
        setNotice('Ссылка скопирована.');
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Загрузка...</div>;
    if (error || !app) return <div style={{ maxWidth: '640px', margin: '40px auto', color: '#b00020' }}>{error}</div>;

    const canReapply = app.status === 'REJECTED' || app.status === 'WITHDRAWN';
    const canUpload = app.status === 'PENDING' && app.documents.length < 5;
    const canWithdraw = app.status === 'PENDING' || app.status === 'APPROVED';

    return (
        <div style={{ maxWidth: '820px', margin: '0 auto', fontFamily: 'sans-serif' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                <h1 style={{ margin: 0 }}>Заявка тренера</h1>
                <span style={{ padding: '6px 12px', borderRadius: '999px', background: '#eef1f3', color: STATUS_COLORS[app.status] || '#333', fontWeight: 600 }}>
                    {STATUS_LABELS[app.status] || app.status}
                </span>
            </div>
            <p style={{ color: '#6c757d' }}>
                {app.first_name} {app.last_name} · {app.email} · создана {formatDate(app.created_at)}
            </p>

            {notice && <div style={{ background: '#e7f5ff', padding: '10px', borderRadius: '6px', marginBottom: '14px' }}>{notice}</div>}

            {app.status === 'PENDING' && (
                <div style={{ background: '#fff8e1', padding: '14px', borderRadius: '8px', marginBottom: '18px' }}>
                    Заявка проверяется вручную. Сохраните эту страницу — по ней можно следить за статусом и загрузить документы.
                </div>
            )}
            {app.status === 'APPROVED' && (
                <div style={{ background: '#e8f5e9', padding: '14px', borderRadius: '8px', marginBottom: '18px' }}>
                    Заявка одобрена. Приглашение отправлено на <b>{app.invite_email || app.email}</b>
                    {app.invite_expires_at ? `, оно действует до ${formatDate(app.invite_expires_at)}.` : '.'}
                </div>
            )}
            {app.status === 'REJECTED' && (
                <div style={{ background: '#fdecef', padding: '14px', borderRadius: '8px', marginBottom: '18px' }}>
                    <b>Причина:</b> {app.rejection_reason || 'не указана'}
                </div>
            )}
            {app.status === 'ACCEPTED' && (
                <div style={{ background: '#e8f5e9', padding: '14px', borderRadius: '8px', marginBottom: '18px' }}>
                    Тренерский аккаунт создан. <a href="/login">Войти</a>
                </div>
            )}

            <section style={{ marginTop: '24px' }}>
                <h2 style={{ fontSize: '20px' }}>Документы</h2>
                <p style={{ color: '#6c757d', fontSize: '14px' }}>Опционально: до 5 файлов, PDF/JPG/PNG, до 10 МБ.</p>
                {app.documents.length === 0 && <p>Пока нет загруженных документов.</p>}
                <ul style={{ paddingLeft: '20px' }}>
                    {app.documents.map((doc) => (
                        <li key={doc.id} style={{ marginBottom: '6px' }}>
                            {doc.file_name} · {Math.round(doc.size_bytes / 1024)} КБ ·{' '}
                            {doc.confirmed_at ? 'загружен' : 'ожидает подтверждения'}
                        </li>
                    ))}
                </ul>
                {canUpload && (
                    <input
                        type="file"
                        accept="application/pdf,image/jpeg,image/png"
                        disabled={uploading}
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) upload(file);
                            e.target.value = '';
                        }}
                    />
                )}
                {uploading && <div style={{ color: '#007bff' }}>Загружаем...</div>}
                {uploadError && <div style={{ color: '#b00020', marginTop: '8px' }}>{uploadError}</div>}
            </section>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '24px' }}>
                <button onClick={copyLink} style={secondaryButton}>Скопировать ссылку на заявку</button>
                {canWithdraw && <button onClick={withdraw} style={{ ...secondaryButton, color: '#b00020' }}>Отозвать заявку</button>}
                {canReapply && !editing && <button onClick={() => setEditing(true)} style={primaryButton}>Подать заново</button>}
            </div>

            {canReapply && editing && (
                <section style={{ marginTop: '28px', borderTop: '1px solid #dee2e6', paddingTop: '22px' }}>
                    <h2 style={{ fontSize: '20px' }}>Повторная заявка</h2>
                    <CoachApplicationForm
                        initial={app}
                        submitLabel="Отправить повторно"
                        submitting={submitting}
                        error={uploadError}
                        onSubmit={reapply}
                    />
                </section>
            )}

            <section style={{ marginTop: '32px', color: '#6c757d', fontSize: '13px' }}>
                Отклонённые и отозванные заявки хранятся 12 месяцев; документы удаляются через 12 месяцев после решения или сразу при отзыве.
            </section>
        </div>
    );
}

function formatDate(value: string) {
    return new Date(value).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' });
}

const primaryButton: CSSProperties = { padding: '10px 16px', background: '#007bff', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' };
const secondaryButton: CSSProperties = { padding: '10px 16px', background: '#fff', color: '#333', border: '1px solid #ced4da', borderRadius: '6px', cursor: 'pointer' };
