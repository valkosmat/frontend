import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/axios';
import { getApiError } from '../api/errors';
import { CoachApplicationForm } from '../components/CoachApplicationForm';
import type { CoachApplicationPayload } from '../components/CoachApplicationForm';

export function CoachApplyPage() {
    const navigate = useNavigate();
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const submit = async (payload: CoachApplicationPayload) => {
        setSubmitting(true);
        setError('');
        try {
            const response = await apiClient.post('/api/v1/coach-applications', payload);
            const token = response.data.token as string;
            localStorage.setItem('coach_application_token', token);
            navigate(`/coach/application/${token}`);
        } catch (err) {
            const info = getApiError(err);
            if (info.status === 409) {
                setError('Заявка с этим email уже ожидает рассмотрения. Проверьте статус по ссылке из письма.');
            } else if (info.code === 'consent_required') {
                setError('Нужно согласие на обработку персональных данных.');
            } else {
                setError(info.message || info.code || 'Не удалось отправить заявку');
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div style={{ maxWidth: '820px', margin: '0 auto', fontFamily: 'sans-serif' }}>
            <h1 style={{ marginBottom: '8px' }}>Стать тренером Padel AI</h1>
            <p style={{ color: '#495057', marginBottom: '24px', lineHeight: 1.6 }}>
                Заполните заявку — мы проверим её вручную и отправим приглашение на указанный email.
                Тренерский аккаунт создаётся отдельно от студенческого, поэтому email должен быть свободен.
            </p>
            <CoachApplicationForm submitLabel="Отправить заявку" submitting={submitting} error={error} onSubmit={submit} />
            <p style={{ marginTop: '18px', color: '#6c757d' }}>
                Уже есть аккаунт? <a href="/login">Войти</a>
            </p>
        </div>
    );
}
