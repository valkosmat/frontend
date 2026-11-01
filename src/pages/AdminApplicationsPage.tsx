import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/axios';
import { getApiError } from '../api/errors';

interface Application {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    status: string;
    created_at: string;
    experience_years: number;
    city: string;
}

const STATUS_LABELS: Record<string, string> = {
    PENDING: 'На рассмотрении',
    APPROVED: 'Одобрена',
    REJECTED: 'Отклонена',
    WITHDRAWN: 'Отозвана',
    ACCEPTED: 'Принята',
};

export function AdminApplicationsPage() {
    const [applications, setApplications] = useState<Application[]>([]);
    const [total, setTotal] = useState(0);
    const [status, setStatus] = useState('PENDING');
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [offset, setOffset] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const limit = 20;

    const load = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
            if (status) params.set('status', status);
            if (search) params.set('search', search);
            const response = await apiClient.get(`/api/v1/admin/coach-applications?${params.toString()}`);
            setApplications(response.data.applications || []);
            setTotal(response.data.total || 0);
        } catch (err) {
            const info = getApiError(err);
            setError(info.status === 403 ? 'Нет доступа: нужна роль администратора' : 'Не удалось загрузить заявки');
        } finally {
            setLoading(false);
        }
    }, [status, search, offset]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        load();
    }, [load]);

    const applySearch = (event: FormEvent) => {
        event.preventDefault();
        setOffset(0);
        setSearch(searchInput.trim());
    };

    return (
        <div style={{ maxWidth: '1100px', margin: '0 auto', fontFamily: 'sans-serif' }}>
            <h1>Заявки тренеров</h1>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '18px' }}>
                <select
                    value={status}
                    onChange={(e) => { setStatus(e.target.value); setOffset(0); }}
                    style={{ padding: '9px', borderRadius: '6px', border: '1px solid #ced4da' }}
                >
                    <option value="">Все статусы</option>
                    {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <form onSubmit={applySearch} style={{ display: 'flex', gap: '8px' }}>
                    <input
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Имя или email"
                        style={{ padding: '9px', borderRadius: '6px', border: '1px solid #ced4da', minWidth: '220px' }}
                    />
                    <button type="submit" style={buttonStyle}>Найти</button>
                </form>
                <span style={{ color: '#6c757d' }}>Всего: {total}</span>
            </div>

            {error && <div style={{ color: '#b00020', marginBottom: '12px' }}>{error}</div>}
            {loading ? <div>Загрузка...</div> : (
                <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
                    <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>
                            <th style={cellStyle}>ID</th>
                            <th style={cellStyle}>Кандидат</th>
                            <th style={cellStyle}>Email</th>
                            <th style={cellStyle}>Опыт</th>
                            <th style={cellStyle}>Город</th>
                            <th style={cellStyle}>Статус</th>
                            <th style={cellStyle}>Создана</th>
                        </tr>
                    </thead>
                    <tbody>
                        {applications.map((app) => (
                            <tr key={app.id} style={{ borderBottom: '1px solid #f1f3f5' }}>
                                <td style={cellStyle}>{app.id}</td>
                                <td style={cellStyle}><Link to={`/admin/applications/${app.id}`}>{app.first_name} {app.last_name}</Link></td>
                                <td style={cellStyle}>{app.email}</td>
                                <td style={cellStyle}>{app.experience_years} лет</td>
                                <td style={cellStyle}>{app.city || '—'}</td>
                                <td style={cellStyle}>{STATUS_LABELS[app.status] || app.status}</td>
                                <td style={cellStyle}>{new Date(app.created_at).toLocaleDateString('ru-RU')}</td>
                            </tr>
                        ))}
                        {applications.length === 0 && (
                            <tr><td colSpan={7} style={{ ...cellStyle, color: '#6c757d' }}>Заявок нет</td></tr>
                        )}
                    </tbody>
                </table>
            )}

            <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - limit))} style={buttonStyle}>Назад</button>
                <button disabled={offset + limit >= total} onClick={() => setOffset(offset + limit)} style={buttonStyle}>Вперёд</button>
            </div>
        </div>
    );
}

const cellStyle: CSSProperties = { padding: '10px 8px', verticalAlign: 'top' };
const buttonStyle: CSSProperties = { padding: '9px 14px', background: '#fff', border: '1px solid #ced4da', borderRadius: '6px', cursor: 'pointer' };
