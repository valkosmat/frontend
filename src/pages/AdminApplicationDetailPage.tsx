import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiClient } from '../api/axios';
import { getApiError } from '../api/errors';

interface Application {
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
    reapply_count: number;
    admin_note: string;
    rejection_reason: string;
    consent_version: string;
    consent_at: string;
    reviewed_at?: string;
    invite_sent_at?: string;
    accepted_at?: string;
    created_at: string;
}

interface Document {
    id: number;
    file_name: string;
    content_type: string;
    size_bytes: number;
    confirmed_at?: string;
    created_at: string;
}

interface Event {
    id: number;
    event_type: string;
    actor_type: string;
    actor_id?: number;
    payload?: Record<string, unknown>;
    created_at: string;
}

interface Invite {
    id: number;
    email: string;
    url?: string;
    expires_at: string;
    used_at?: string;
    revoked_at?: string;
    created_at: string;
}

interface Detail {
    application: Application;
    documents: Document[];
    events: Event[];
    invite?: Invite;
}

const STATUS_LABELS: Record<string, string> = {
    PENDING: 'На рассмотрении',
    APPROVED: 'Одобрена',
    REJECTED: 'Отклонена',
    WITHDRAWN: 'Отозвана',
    ACCEPTED: 'Принята',
};

export function AdminApplicationDetailPage() {
    const { id = '' } = useParams();
    const [detail, setDetail] = useState<Detail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);
    const [accountEmail, setAccountEmail] = useState('');
    const [rejectReason, setRejectReason] = useState('');
    const [note, setNote] = useState('');
    const [inviteLink, setInviteLink] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const response = await apiClient.get(`/api/v1/admin/coach-applications/${id}`);
            setDetail({
                ...response.data,
                documents: response.data.documents || [],
                events: response.data.events || [],
            });
            setAccountEmail(response.data.invite?.email || response.data.application.email || '');
            setNote(response.data.application.admin_note || '');
            setError('');
        } catch (err) {
            const info = getApiError(err);
            setError(info.status === 403 ? 'Нет доступа: нужна роль администратора' : 'Не удалось загрузить заявку');
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        load();
    }, [load]);

    const run = async (action: () => Promise<void>, success: string) => {
        setBusy(true);
        setError('');
        setMessage('');
        try {
            await action();
            setMessage(success);
            await load();
        } catch (err) {
            const info = getApiError(err);
            const code = info.code;
            if (code === 'email_taken') {
                setError('Этот email уже занят. Укажите другой email для тренерского аккаунта.');
            } else if (code === 'invalid_status') {
                setError(info.message || 'Действие недоступно в текущем статусе.');
            } else {
                setError(info.message || 'Не удалось выполнить действие');
            }
        } finally {
            setBusy(false);
        }
    };

    const approve = () => run(async () => {
        const response = await apiClient.post(`/api/v1/admin/coach-applications/${id}/approve`, { account_email: accountEmail });
        setInviteLink(response.data.invite?.url || '');
    }, 'Заявка одобрена. Ссылка на инвайт готова.');

    const reject = () => {
        if (!rejectReason.trim()) {
            setError('Укажите причину отклонения');
            return;
        }
        if (!window.confirm('Отклонить заявку?')) return;
        run(async () => {
            await apiClient.post(`/api/v1/admin/coach-applications/${id}/reject`, { reason: rejectReason.trim() });
        }, 'Заявка отклонена.');
    };

    const resend = () => run(async () => {
        const response = await apiClient.post(`/api/v1/admin/coach-applications/${id}/invite/resend`, { account_email: accountEmail || undefined });
        setInviteLink(response.data.invite?.url || '');
    }, 'Приглашение переотправлено. Новая ссылка готова.');

    const revoke = () => {
        if (!window.confirm('Отозвать приглашение?')) return;
        run(async () => {
            await apiClient.post(`/api/v1/admin/coach-applications/${id}/invite/revoke`);
            setInviteLink('');
        }, 'Приглашение отозвано.');
    };

    const copyInviteLink = async () => {
        try {
            await navigator.clipboard.writeText(inviteLink);
            setMessage('Ссылка скопирована.');
        } catch {
            setError('Не удалось скопировать ссылку');
        }
    };

    const saveNote = () => run(async () => {
        await apiClient.patch(`/api/v1/admin/coach-applications/${id}`, { admin_note: note });
    }, 'Заметка сохранена.');

    const openDocument = async (documentId: number) => {
        try {
            const response = await apiClient.get(`/api/v1/admin/coach-applications/${id}/documents/${documentId}/url`);
            window.open(response.data.url, '_blank', 'noopener,noreferrer');
        } catch {
            setError('Не удалось получить ссылку на документ');
        }
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Загрузка...</div>;
    if (!detail) return <div style={{ maxWidth: '700px', margin: '40px auto', color: '#b00020' }}>{error || 'Заявка не найдена'}</div>;

    const app = detail.application;
    const inviteActive = detail.invite && !detail.invite.used_at && !detail.invite.revoked_at;

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', fontFamily: 'sans-serif' }}>
            <Link to="/admin/applications">← К списку заявок</Link>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginTop: '12px' }}>
                <h1 style={{ margin: 0 }}>Заявка #{app.id}: {app.first_name} {app.last_name}</h1>
                <span style={{ padding: '6px 12px', borderRadius: '999px', background: '#eef1f3', fontWeight: 600 }}>
                    {STATUS_LABELS[app.status] || app.status}
                </span>
            </div>

            {error && <div style={{ background: '#fdecef', color: '#b00020', padding: '10px', borderRadius: '6px', margin: '14px 0' }}>{error}</div>}
            {message && <div style={{ background: '#e7f5ff', padding: '10px', borderRadius: '6px', margin: '14px 0' }}>{message}</div>}

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: '24px', marginTop: '20px' }}>
                <section>
                    <h2 style={{ fontSize: '20px' }}>Кандидат</h2>
                    <Info label="Email" value={app.email} />
                    <Info label="Телефон" value={app.phone || '—'} />
                    <Info label="Город" value={app.city || '—'} />
                    <Info label="Опыт" value={`${app.experience_years} лет`} />
                    <Info label="Ставка" value={`${app.hourly_rate} ₽/час`} />
                    <Info label="Часовой пояс" value={app.timezone} />
                    <Info label="Специализации" value={app.specialties.join(', ') || '—'} />
                    <Info label="Языки" value={app.languages.join(', ') || '—'} />
                    <Info label="Создана" value={formatDate(app.created_at)} />
                    <Info label="Повторных подач" value={String(app.reapply_count)} />
                    <Info label="Согласие" value={`${app.consent_version} · ${formatDate(app.consent_at)}`} />

                    <h3>О себе</h3>
                    <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{app.bio}</p>
                    {app.motivation && <><h3>Мотивация</h3><p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{app.motivation}</p></>}

                    <h3>Документы</h3>
                    {detail.documents.length === 0 && <p style={{ color: '#6c757d' }}>Нет документов</p>}
                    <ul style={{ paddingLeft: '20px' }}>
                        {detail.documents.map((doc) => (
                            <li key={doc.id} style={{ marginBottom: '8px' }}>
                                {doc.confirmed_at ? (
                                    <button onClick={() => openDocument(doc.id)} style={{ background: 'none', border: 'none', color: '#007bff', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}>
                                        {doc.file_name}
                                    </button>
                                ) : (
                                    <span style={{ color: '#6c757d' }}>{doc.file_name} (не загружен)</span>
                                )}
                                {' '}· {Math.round(doc.size_bytes / 1024)} КБ
                            </li>
                        ))}
                    </ul>

                    <h3>История</h3>
                    <ul style={{ paddingLeft: '20px', fontSize: '14px' }}>
                        {detail.events.map((event) => (
                            <li key={event.id} style={{ marginBottom: '6px' }}>
                                <b>{event.event_type}</b> · {event.actor_type} · {formatDate(event.created_at)}
                                {event.payload && <span style={{ color: '#6c757d' }}> · {JSON.stringify(event.payload)}</span>}
                            </li>
                        ))}
                        {detail.events.length === 0 && <li style={{ color: '#6c757d' }}>Событий пока нет</li>}
                    </ul>
                </section>

                <aside>
                    <section style={cardStyle}>
                        <h3 style={{ marginTop: 0 }}>Модерация</h3>
                        {app.status === 'PENDING' ? (
                            <>
                                <label style={labelStyle}>Email аккаунта</label>
                                <input value={accountEmail} onChange={(e) => setAccountEmail(e.target.value)} style={inputStyle} />
                                <p style={{ fontSize: '13px', color: '#6c757d' }}>
                                    По умолчанию контактный email. Если он занят студентом — укажите другой.
                                </p>
                                <button disabled={busy} onClick={approve} style={{ ...primaryButton, width: '100%', marginBottom: '10px' }}>Одобрить и отправить инвайт</button>
                                <label style={labelStyle}>Причина отклонения</label>
                                <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
                                <button disabled={busy} onClick={reject} style={{ ...dangerButton, width: '100%' }}>Отклонить</button>
                            </>
                        ) : (
                            <p style={{ color: '#6c757d' }}>Решение уже принято.</p>
                        )}
                    </section>

                    {detail.invite && (
                        <section style={cardStyle}>
                            <h3 style={{ marginTop: 0 }}>Приглашение</h3>
                            <Info label="Email" value={detail.invite.email} />
                            <Info label="Действует до" value={formatDate(detail.invite.expires_at)} />
                            <Info label="Статус" value={detail.invite.used_at ? 'использовано' : detail.invite.revoked_at ? 'отозвано' : 'активно'} />
                            {inviteLink && (
                                <div style={{ marginTop: '12px' }}>
                                    <label style={labelStyle}>Ссылка для отправки тренеру</label>
                                    <input readOnly value={inviteLink} onFocus={(e) => e.currentTarget.select()} style={inputStyle} />
                                    <button onClick={copyInviteLink} style={{ ...primaryButton, marginTop: '8px', width: '100%' }}>Скопировать ссылку</button>
                                </div>
                            )}
                            {app.status === 'APPROVED' && (
                                <>
                                    <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                                        <button disabled={busy} onClick={resend} style={secondaryButton}>Переотправить и получить ссылку</button>
                                        {inviteActive && <button disabled={busy} onClick={revoke} style={{ ...secondaryButton, color: '#b00020' }}>Отозвать</button>}
                                    </div>
                                    <p style={{ fontSize: '12px', color: '#6c757d', marginBottom: 0 }}>
                                        Ссылка показывается только сразу после создания или переотправки. Старая ссылка при этом перестаёт работать.
                                    </p>
                                </>
                            )}
                        </section>
                    )}

                    <section style={cardStyle}>
                        <h3 style={{ marginTop: 0 }}>Заметка админа</h3>
                        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={5} style={{ ...inputStyle, resize: 'vertical' }} />
                        <button disabled={busy} onClick={saveNote} style={{ ...secondaryButton, marginTop: '8px' }}>Сохранить заметку</button>
                    </section>
                </aside>
            </div>
        </div>
    );
}

function Info({ label, value }: { label: string; value: string }) {
    return (
        <div style={{ display: 'flex', gap: '8px', padding: '4px 0', fontSize: '14px' }}>
            <span style={{ color: '#6c757d', minWidth: '150px' }}>{label}:</span>
            <span>{value}</span>
        </div>
    );
}

function formatDate(value: string) {
    return new Date(value).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' });
}

const cardStyle: CSSProperties = { background: '#f8f9fa', border: '1px solid #dee2e6', borderRadius: '8px', padding: '16px', marginBottom: '16px' };
const labelStyle: CSSProperties = { display: 'block', fontSize: '13px', fontWeight: 600, margin: '8px 0 4px' };
const inputStyle: CSSProperties = { width: '100%', padding: '9px', border: '1px solid #ced4da', borderRadius: '6px', boxSizing: 'border-box' };
const primaryButton: CSSProperties = { padding: '10px', background: '#007bff', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' };
const secondaryButton: CSSProperties = { padding: '8px 12px', background: '#fff', color: '#333', border: '1px solid #ced4da', borderRadius: '6px', cursor: 'pointer' };
const dangerButton: CSSProperties = { padding: '10px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' };
