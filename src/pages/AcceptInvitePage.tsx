import { useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { apiClient } from '../api/axios';
import { getApiError } from '../api/errors';

export function AcceptInvitePage() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const token = params.get('token') || '';
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setError('');
        if (password !== confirm) {
            setError('Пароли не совпадают');
            return;
        }
        setSubmitting(true);
        try {
            const response = await apiClient.post('/api/v1/coach-invites/accept', { token, password });
            localStorage.setItem('token', response.data.token);
            localStorage.setItem('user_id', String(response.data.user.id));
            apiClient.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
            navigate('/coach/dashboard', { replace: true });
        } catch (err) {
            const info = getApiError(err);
            const code = info.code;
            if (code === 'email_taken') {
                setError('Этот email уже занят. Попросите администратора отправить приглашение на другой email.');
            } else if (code === 'invite_expired') {
                setError('Срок действия приглашения истёк. Попросите отправить его заново.');
            } else if (code === 'invalid_status') {
                setError('Приглашение уже использовано или отозвано.');
            } else if (info.status === 404) {
                setError('Приглашение не найдено.');
            } else {
                setError(info.message || 'Не удалось создать аккаунт');
            }
        } finally {
            setSubmitting(false);
        }
    };

    if (!token) {
        return <div style={{ maxWidth: '520px', margin: '40px auto', color: '#b00020' }}>В ссылке нет токена приглашения.</div>;
    }

    return (
        <div style={{ maxWidth: '520px', margin: '50px auto', fontFamily: 'sans-serif' }}>
            <h1>Создание тренерского аккаунта</h1>
            <p style={{ color: '#495057', lineHeight: 1.6 }}>
                Придумайте пароль. Аккаунт будет создан на email, на который пришло приглашение.
                Если у вас уже есть студенческий аккаунт, это будет отдельный тренерский аккаунт.
            </p>
            {error && <div style={{ background: '#fdecef', color: '#b00020', padding: '10px', borderRadius: '6px', marginBottom: '14px' }}>{error}</div>}
            <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <input
                    type="password"
                    required
                    minLength={6}
                    maxLength={72}
                    placeholder="Пароль"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={inputStyle}
                />
                <input
                    type="password"
                    required
                    minLength={6}
                    maxLength={72}
                    placeholder="Повторите пароль"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    style={inputStyle}
                />
                <button type="submit" disabled={submitting} style={{ padding: '12px', background: '#007bff', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '16px' }}>
                    {submitting ? 'Создаём...' : 'Создать аккаунт'}
                </button>
            </form>
        </div>
    );
}

const inputStyle: CSSProperties = { padding: '10px', fontSize: '16px', border: '1px solid #ced4da', borderRadius: '6px' };
