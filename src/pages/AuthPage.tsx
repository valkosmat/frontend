import { useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { apiClient } from '../api/axios';
import { getApiError } from '../api/errors';

export const AuthPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [isLogin, setIsLogin] = useState(location.pathname === '/login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');

        const endpoint = isLogin ? '/api/v1/login' : '/api/v1/register';
        try {
            const payload = isLogin
                ? { email, password }
                : { email, password, first_name: firstName, last_name: lastName };
            const response = await apiClient.post(endpoint, payload);

            if (response.data.token) {
                localStorage.setItem('token', response.data.token);
                localStorage.setItem('user_id', String(response.data.user.id));
                apiClient.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
                navigate('/videos', { replace: true });
            }
        } catch (err) {
            const info = getApiError(err);
            if (info.code === 'account suspended') {
                setError('Аккаунт заблокирован. Обратитесь в поддержку.');
            } else {
                setError(info.code || 'Произошла ошибка при запросе');
            }
        }
    };

    return (
        <div style={{ maxWidth: '460px', margin: '50px auto', fontFamily: 'sans-serif' }}>
            <h2>{isLogin ? 'Вход в систему' : 'Регистрация студента'}</h2>

            {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    style={inputStyle}
                />
                {!isLogin && (
                    <>
                        <input
                            type="text"
                            placeholder="Имя"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            required
                            style={inputStyle}
                        />
                        <input
                            type="text"
                            placeholder="Фамилия"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            required
                            style={inputStyle}
                        />
                    </>
                )}
                <input
                    type="password"
                    placeholder="Пароль"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    style={inputStyle}
                />
                <button type="submit" style={{ padding: '10px', fontSize: '16px', background: '#007bff', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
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

            <div style={{ borderTop: '1px solid #dee2e6', marginTop: '24px', paddingTop: '18px', textAlign: 'center' }}>
                <div style={{ color: '#6c757d', marginBottom: '8px' }}>Вы тренер?</div>
                <a href="/coach/apply" style={{ color: '#007bff' }}>Подать заявку на тренерский аккаунт</a>
            </div>
        </div>
    );
};

const inputStyle: CSSProperties = { padding: '10px', fontSize: '16px', border: '1px solid #ced4da', borderRadius: '6px' };
