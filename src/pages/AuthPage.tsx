import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { apiClient } from '../api/axios';

export const AuthPage: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [isLogin, setIsLogin] = useState(location.pathname === '/login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [error, setError] = useState('');

    // Coach fields
    const [isCoach, setIsCoach] = useState(false);
    const [coachBio, setCoachBio] = useState('');
    const [hourlyRate, setHourlyRate] = useState('');
    const [specialties, setSpecialties] = useState('');
    const [languages, setLanguages] = useState('');
    const [timezone, setTimezone] = useState('Europe/Moscow');
    const [calendarUrl, setCalendarUrl] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        const endpoint = isLogin ? '/api/v1/login' : '/api/v1/register';

        try {
            const payload = isLogin
                ? { email, password }
                : {
                    email,
                    password,
                    first_name: firstName,
                    last_name: lastName,
                    is_coach: isCoach,
                    coach_bio: coachBio,
                    hourly_rate: hourlyRate ? parseFloat(hourlyRate) : 0,
                    specialties: specialties ? specialties.split(',').map(s => s.trim()) : [],
                    languages: languages ? languages.split(',').map(s => s.trim()) : [],
                    timezone: timezone || 'Europe/Moscow',
                    calendar_url: calendarUrl,
                };

            const response = await apiClient.post(endpoint, payload);

            if (response.data.token) {
                localStorage.setItem('token', response.data.token);
                localStorage.setItem('user_id', String(response.data.user.id));
                apiClient.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
                navigate('/videos', { replace: true });
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Произошла ошибка при запросе');
        }
    };

    return (
        <div style={{ maxWidth: '500px', margin: '50px auto', fontFamily: 'sans-serif' }}>
            <h2>{isLogin ? 'Вход в систему' : 'Регистрация'}</h2>

            {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    style={{ padding: '10px', fontSize: '16px' }}
                />
                {!isLogin && (
                    <>
                        <input
                            type="text"
                            placeholder="Имя"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            required
                            style={{ padding: '10px', fontSize: '16px' }}
                        />
                        <input
                            type="text"
                            placeholder="Фамилия"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            required
                            style={{ padding: '10px', fontSize: '16px' }}
                        />
                    </>
                )}

                {!isLogin && (
                    <div style={{ border: '1px solid #dee2e6', borderRadius: '8px', padding: '16px', background: '#f8f9fa', marginTop: '8px' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '12px', fontWeight: '500' }}>
                            <input
                                type="checkbox"
                                checked={isCoach}
                                onChange={(e) => setIsCoach(e.target.checked)}
                                style={{ transform: 'scale(1.2)' }}
                            />
                            Я тренер (показать поля тренера)
                        </label>

                        {isCoach && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px', fontWeight: '500' }}>О себе (био)</label>
                                    <textarea
                                        value={coachBio}
                                        onChange={(e) => setCoachBio(e.target.value)}
                                        rows={3}
                                        placeholder="Расскажите о своем опыте, методике..."
                                        style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #ced4da', borderRadius: '4px', fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box' }}
                                    />
                                </div>

                                <div style={{ display: 'flex', gap: '12px' }}>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px', fontWeight: '500' }}>Ставка в час (₽)</label>
                                        <input
                                            type="number"
                                            value={hourlyRate}
                                            onChange={(e) => setHourlyRate(e.target.value)}
                                            min="0"
                                            step="1"
                                            style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #ced4da', borderRadius: '4px', boxSizing: 'border-box' }}
                                        />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px', fontWeight: '500' }}>Часовой пояс</label>
                                        <input
                                            type="text"
                                            value={timezone}
                                            onChange={(e) => setTimezone(e.target.value)}
                                            style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #ced4da', borderRadius: '4px', boxSizing: 'border-box' }}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px', fontWeight: '500' }}>Специализации (через запятую)</label>
                                    <input
                                        type="text"
                                        value={specialties}
                                        onChange={(e) => setSpecialties(e.target.value)}
                                        placeholder="technique, tactics, physical, mental"
                                        style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #ced4da', borderRadius: '4px', boxSizing: 'border-box' }}
                                    />
                                </div>

                                <div>
                                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px', fontWeight: '500' }}>Языки (через запятую)</label>
                                    <input
                                        type="text"
                                        value={languages}
                                        onChange={(e) => setLanguages(e.target.value)}
                                        placeholder="ru, en, es"
                                        style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #ced4da', borderRadius: '4px', boxSizing: 'border-box' }}
                                    />
                                </div>

                                <div>
                                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px', fontWeight: '500' }}>Ссылка на календарь (опционально)</label>
                                    <input
                                        type="url"
                                        value={calendarUrl}
                                        onChange={(e) => setCalendarUrl(e.target.value)}
                                        placeholder="https://calendly.com/yourname"
                                        style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #ced4da', borderRadius: '4px', boxSizing: 'border-box' }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}
                <input
                    type="password"
                    placeholder="Пароль"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    style={{ padding: '10px', fontSize: '16px' }}
                />
                <button type="submit" style={{ padding: '10px', fontSize: '16px', background: '#007bff', color: '#fff', border: 'none', cursor: 'pointer', marginTop: '8px' }}>
                    {isLogin ? 'Войти' : 'Зарегистрироваться'}
                </button>
            </form>

            <p style={{ marginTop: '15px', textAlign: 'center' }}>
                {isLogin ? 'Нет аккаунта?' : 'Уже есть аккаунт?'}{' '}
                <span
                    onClick={() => {
                        setIsLogin(!isLogin);
                        navigate(isLogin ? '/register' : '/login', { replace: true });
                    }}
                    style={{ color: '#007bff', cursor: 'pointer', textDecoration: 'underline' }}
                >
                {isLogin ? 'Зарегистрироваться' : 'Войти'}
            </span>
            </p>
        </div>
    );
};