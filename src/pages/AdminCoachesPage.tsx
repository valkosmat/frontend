import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { apiClient } from '../api/axios';
import { getApiError } from '../api/errors';

interface Coach {
    user_id: number;
    email: string;
    first_name: string;
    last_name: string;
    status: string;
    hourly_rate: number;
    specialties: string[];
    created_at: string;
}

export function AdminCoachesPage() {
    const [coaches, setCoaches] = useState<Coach[]>([]);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [busyId, setBusyId] = useState<number | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ limit: '100' });
            if (search) params.set('search', search);
            const response = await apiClient.get(`/api/v1/admin/coaches?${params.toString()}`);
            setCoaches(response.data.coaches || []);
            setError('');
        } catch (err) {
            const info = getApiError(err);
            setError(info.status === 403 ? 'Нет доступа: нужна роль администратора' : 'Не удалось загрузить тренеров');
        } finally {
            setLoading(false);
        }
    }, [search]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        load();
    }, [load]);

    const toggle = async (coach: Coach) => {
        const nextStatus = coach.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
        const text = nextStatus === 'SUSPENDED'
            ? `Заблокировать ${coach.first_name} ${coach.last_name}? Он исчезнет из каталога, новые заказы будут запрещены.`
            : `Разблокировать ${coach.first_name} ${coach.last_name}?`;
        if (!window.confirm(text)) return;
        setBusyId(coach.user_id);
        try {
            await apiClient.patch(`/api/v1/admin/coaches/${coach.user_id}/status`, { status: nextStatus });
            await load();
        } catch (err) {
            const info = getApiError(err);
            setError(info.message || 'Не удалось изменить статус');
        } finally {
            setBusyId(null);
        }
    };

    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        setSearch(searchInput.trim());
    };

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', fontFamily: 'sans-serif' }}>
            <h1>Тренеры</h1>
            <form onSubmit={submitSearch} style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
                <input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Имя, фамилия или email"
                    style={{ padding: '9px', borderRadius: '6px', border: '1px solid #ced4da', minWidth: '260px' }}
                />
                <button type="submit" style={buttonStyle}>Найти</button>
            </form>

            {error && <div style={{ color: '#b00020', marginBottom: '12px' }}>{error}</div>}
            {loading ? <div>Загрузка...</div> : (
                <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
                    <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>
                            <th style={cellStyle}>ID</th>
                            <th style={cellStyle}>Тренер</th>
                            <th style={cellStyle}>Email</th>
                            <th style={cellStyle}>Ставка</th>
                            <th style={cellStyle}>Статус</th>
                            <th style={cellStyle}>Действие</th>
                        </tr>
                    </thead>
                    <tbody>
                        {coaches.map((coach) => (
                            <tr key={coach.user_id} style={{ borderBottom: '1px solid #f1f3f5' }}>
                                <td style={cellStyle}>{coach.user_id}</td>
                                <td style={cellStyle}>{coach.first_name} {coach.last_name}</td>
                                <td style={cellStyle}>{coach.email}</td>
                                <td style={cellStyle}>{coach.hourly_rate} ₽</td>
                                <td style={cellStyle}>
                                    <span style={{ color: coach.status === 'ACTIVE' ? '#0f5132' : '#842029', fontWeight: 600 }}>
                                        {coach.status === 'ACTIVE' ? 'Активен' : 'Заблокирован'}
                                    </span>
                                </td>
                                <td style={cellStyle}>
                                    <button disabled={busyId === coach.user_id} onClick={() => toggle(coach)} style={buttonStyle}>
                                        {coach.status === 'ACTIVE' ? 'Заблокировать' : 'Разблокировать'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {coaches.length === 0 && (
                            <tr><td colSpan={6} style={{ ...cellStyle, color: '#6c757d' }}>Тренеров нет</td></tr>
                        )}
                    </tbody>
                </table>
            )}
        </div>
    );
}

const cellStyle: CSSProperties = { padding: '10px 8px', verticalAlign: 'top' };
const buttonStyle: CSSProperties = { padding: '8px 12px', background: '#fff', border: '1px solid #ced4da', borderRadius: '6px', cursor: 'pointer' };
