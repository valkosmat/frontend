import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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

interface Filters {
    search: string;
    specialties: string;
    languages: string;
    min_rate: string;
    max_rate: string;
    limit: number;
    offset: number;
}

export function CoachesPage() {
    const [coaches, setCoaches] = useState<Coach[]>([]);
    const [loading, setLoading] = useState(false);
    const [filters, setFilters] = useState<Filters>({
        search: '',
        specialties: '',
        languages: '',
        min_rate: '',
        max_rate: '',
        limit: 10,
        offset: 0,
    });
    const [totalPages, setTotalPages] = useState(1);
    const navigate = useNavigate();

    const fetchCoaches = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (filters.search) params.append('search', filters.search);
            if (filters.specialties) params.append('specialties', filters.specialties);
            if (filters.languages) params.append('languages', filters.languages);
            if (filters.min_rate) params.append('min_rate', filters.min_rate);
            if (filters.max_rate) params.append('max_rate', filters.max_rate);
            params.append('limit', String(filters.limit));
            params.append('offset', String(filters.offset));

            const res = await apiClient.get(`/api/v1/coaches?${params.toString()}`);
            setCoaches(res.data.coaches || []);
        } catch (err) {
            console.error(err);
            setCoaches([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCoaches();
    }, [filters.search, filters.specialties, filters.languages, filters.min_rate, filters.max_rate, filters.offset]);

    const handleFilterChange = (key: keyof Filters, value: string | number) => {
        setFilters(prev => ({ ...prev, [key]: value, offset: 0 }));
    };

    const goToPage = (page: number) => {
        setFilters(prev => ({ ...prev, offset: (page - 1) * prev.limit }));
    };

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <h1>Каталог тренеров</h1>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '24px', padding: '16px', background: '#f8f9fa', borderRadius: '8px' }}>
                <input
                    type="text"
                    placeholder="Поиск (имя, фамилия, био)..."
                    value={filters.search}
                    onChange={e => handleFilterChange('search', e.target.value)}
                    style={{ flex: 1, minWidth: '200px', padding: '8px 12px', border: '1px solid #ced4da', borderRadius: '4px' }}
                />
                <input
                    type="text"
                    placeholder="Специализации (через запятую)"
                    value={filters.specialties}
                    onChange={e => handleFilterChange('specialties', e.target.value)}
                    style={{ flex: 1, minWidth: '200px', padding: '8px 12px', border: '1px solid #ced4da', borderRadius: '4px' }}
                />
                <input
                    type="text"
                    placeholder="Языки (через запятую)"
                    value={filters.languages}
                    onChange={e => handleFilterChange('languages', e.target.value)}
                    style={{ flex: 1, minWidth: '200px', padding: '8px 12px', border: '1px solid #ced4da', borderRadius: '4px' }}
                />
                <input
                    type="number"
                    placeholder="Мин. цена"
                    value={filters.min_rate}
                    onChange={e => handleFilterChange('min_rate', e.target.value)}
                    style={{ width: '100px', padding: '8px 12px', border: '1px solid #ced4da', borderRadius: '4px' }}
                />
                <input
                    type="number"
                    placeholder="Макс. цена"
                    value={filters.max_rate}
                    onChange={e => handleFilterChange('max_rate', e.target.value)}
                    style={{ width: '100px', padding: '8px 12px', border: '1px solid #ced4da', borderRadius: '4px' }}
                />
            </div>

            {loading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>Загрузка...</div>
            ) : coaches.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#6c757d' }}>Тренеры не найдены</div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                    {coaches.map(coach => (
                        <div key={coach.user_id} style={{ border: '1px solid #dee2e6', borderRadius: '8px', padding: '16px', background: '#fff' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                                <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: '#007bff', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '18px' }}>
                                    {coach.first_name[0]}{coach.last_name[0]}
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: '18px' }}>{coach.first_name} {coach.last_name}</h3>
                                    <span style={{ color: '#6c757d', fontSize: '14px' }}>{coach.hourly_rate} ₽/час</span>
                                </div>
                            </div>

                            {coach.bio && <p style={{ margin: '8px 0', color: '#333', fontSize: '14px' }}>{coach.bio}</p>}

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                                {coach.specialties.map(s => (
                                    <span key={s} style={{ padding: '2px 8px', background: '#e7f1ff', color: '#007bff', borderRadius: '12px', fontSize: '12px' }}>{s}</span>
                                ))}
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                                {coach.languages.map(l => (
                                    <span key={l} style={{ padding: '2px 8px', background: '#e9ecef', color: '#495057', borderRadius: '12px', fontSize: '12px' }}>{l}</span>
                                ))}
                            </div>

                            <div style={{ fontSize: '13px', color: '#6c757d' }}>
                                Часовой пояс: {coach.timezone}
                            </div>

                            <button
                                onClick={() => navigate(`/coaches/${coach.user_id}`)}
                                style={{ marginTop: '12px', width: '100%', padding: '8px', background: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                            >
                                Подробнее
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '24px' }}>
                <button
                    onClick={() => goToPage(Math.ceil((filters.offset + 1) / filters.limit) - 1)}
                    disabled={filters.offset === 0}
                    style={{ padding: '8px 16px', border: '1px solid #ced4da', background: '#fff', borderRadius: '4px', cursor: 'pointer' }}
                >
                    Назад
                </button>
                <span style={{ display: 'flex', alignItems: 'center', padding: '0 16px' }}>
                    Страница {Math.floor(filters.offset / filters.limit) + 1}
                </span>
                <button
                    onClick={() => goToPage(Math.ceil((filters.offset + 1) / filters.limit) + 1)}
                    disabled={coaches.length < filters.limit}
                    style={{ padding: '8px 16px', border: '1px solid #ced4da', background: '#fff', borderRadius: '4px', cursor: 'pointer' }}
                >
                    Вперёд
                </button>
            </div>
        </div>
    );
}