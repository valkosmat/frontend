import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthPage } from './pages/AuthPage';
import { VideosPage } from './pages/VideosPage';
import { UploadPage } from './pages/UploadPage';
import { ClipsPage } from './pages/ClipsPage';
import { CoachesPage } from './pages/CoachesPage';
import { CoachDetailPage } from './pages/CoachDetailPage';
import { OrdersPage } from './pages/OrdersPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { CoachDashboardPage } from './pages/CoachDashboardPage';
import { StudentAnalysisPage } from './pages/StudentAnalysisPage';
import { CoachApplyPage } from './pages/CoachApplyPage';
import { CoachApplicationStatusPage } from './pages/CoachApplicationStatusPage';
import { AcceptInvitePage } from './pages/AcceptInvitePage';
import { AdminApplicationsPage } from './pages/AdminApplicationsPage';
import { AdminApplicationDetailPage } from './pages/AdminApplicationDetailPage';
import { AdminCoachesPage } from './pages/AdminCoachesPage';
import { useEffect, useState } from 'react';
import { apiClient } from './api/axios';

function PrivateLayout() {
    const [authed, setAuthed] = useState(false);
    const [loading, setLoading] = useState(true);
    const [role, setRole] = useState<string | null>(null);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
            try {
                const payload = JSON.parse(atob(token.split('.')[1]));
                setRole(payload.role);
            } catch (e) {
                console.error('Invalid token');
            }
            setAuthed(true);
        }
        setLoading(false);
    }, []);

    if (loading) return <div style={{ textAlign: 'center', padding: '50px' }}>Загрузка...</div>;
    if (!authed) return <Navigate to="/login" replace />;

    const isCoach = role === 'COACH';
    const isAdmin = role === 'ADMIN';

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <header style={{ background: '#f8f9fa', borderBottom: '1px solid #dee2e6', padding: '12px 24px' }}>
                <nav style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', gap: '16px' }}>
                    <span style={{ fontWeight: 'bold', color: '#007bff', cursor: 'pointer' }} onClick={() => window.location.href = '/videos'}>Padel AI</span>
                    <a href="/videos" style={{ textDecoration: 'none', color: '#333' }}>Мои видео</a>
                    <a href="/upload" style={{ textDecoration: 'none', color: '#333' }}>Загрузить</a>
                    <a href="/coaches" style={{ textDecoration: 'none', color: '#333' }}>Тренеры</a>
                    <a href="/orders" style={{ textDecoration: 'none', color: '#333' }}>Заказы</a>
                    <a href="/notifications" style={{ textDecoration: 'none', color: '#333' }}>Уведомления</a>
                    {isCoach && <a href="/coach/dashboard" style={{ textDecoration: 'none', color: '#333' }}>Coach Dashboard</a>}
                    {!isCoach && !isAdmin && <a href="/coach/apply" style={{ textDecoration: 'none', color: '#333' }}>Стать тренером</a>}
                    {isAdmin && <a href="/admin/applications" style={{ textDecoration: 'none', color: '#333' }}>Админка</a>}
                    {isAdmin && <a href="/admin/coaches" style={{ textDecoration: 'none', color: '#333' }}>Тренеры</a>}
                    <div style={{ marginLeft: 'auto' }}>
                        <button onClick={() => { localStorage.removeItem('token'); localStorage.removeItem('user_id'); delete apiClient.defaults.headers.common['Authorization']; window.location.href = '/login'; }} style={{ padding: '6px 12px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Выйти</button>
                    </div>
                </nav>
            </header>
            <main style={{ flex: 1, padding: '24px' }}>
                <Outlet />
            </main>
        </div>
    );
}

function PublicLayout() {
    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <header style={{ background: '#f8f9fa', borderBottom: '1px solid #dee2e6', padding: '12px 24px' }}>
                <nav style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <a href="/login" style={{ fontWeight: 'bold', color: '#007bff', textDecoration: 'none' }}>Padel AI</a>
                    <a href="/coach/apply" style={{ marginLeft: 'auto', textDecoration: 'none', color: '#333' }}>Стать тренером</a>
                    <a href="/login" style={{ textDecoration: 'none', color: '#333' }}>Войти</a>
                    <a href="/register" style={{ textDecoration: 'none', color: '#333' }}>Регистрация</a>
                </nav>
            </header>
            <main style={{ flex: 1, padding: '24px' }}>
                <Outlet />
            </main>
        </div>
    );
}

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<PublicLayout />}>
                    <Route path="/login" element={<AuthPage />} />
                    <Route path="/register" element={<AuthPage />} />
                    <Route path="/coach/apply" element={<CoachApplyPage />} />
                    <Route path="/coach/application/:token" element={<CoachApplicationStatusPage />} />
                    <Route path="/accept-invite" element={<AcceptInvitePage />} />
                </Route>
                <Route element={<PrivateLayout />}>
                    <Route path="/videos" element={<VideosPage />} />
                    <Route path="/upload" element={<UploadPage />} />
                    <Route path="/videos/:videoId/clips" element={<ClipsPage />} />
                    <Route path="/coaches" element={<CoachesPage />} />
                    <Route path="/coaches/:id" element={<CoachDetailPage />} />
                    <Route path="/orders" element={<OrdersPage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                    <Route path="/coach/dashboard" element={<CoachDashboardPage />} />
                    <Route path="/orders/:id/analysis" element={<StudentAnalysisPage />} />
                    <Route path="/admin/applications" element={<AdminApplicationsPage />} />
                    <Route path="/admin/applications/:id" element={<AdminApplicationDetailPage />} />
                    <Route path="/admin/coaches" element={<AdminCoachesPage />} />
                </Route>
                <Route path="/" element={<Navigate to="/videos" replace />} />
                <Route path="*" element={<Navigate to="/videos" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;