import { useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';

export interface CoachApplicationPayload {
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
    consent: boolean;
}

export interface CoachApplicationInitial {
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
    city?: string;
    experience_years?: number;
    bio?: string;
    motivation?: string;
    specialties?: string[];
    languages?: string[];
    timezone?: string;
    hourly_rate?: number;
}

interface Props {
    initial?: CoachApplicationInitial;
    submitLabel: string;
    submitting: boolean;
    error?: string;
    onSubmit: (payload: CoachApplicationPayload) => Promise<void>;
}

const inputStyle: CSSProperties = {
    width: '100%',
    padding: '10px',
    fontSize: '15px',
    border: '1px solid #ced4da',
    borderRadius: '6px',
    boxSizing: 'border-box',
};

const labelStyle: CSSProperties = { display: 'block', marginBottom: '6px', fontWeight: 600, fontSize: '14px' };

export function CoachApplicationForm({ initial, submitLabel, submitting, error, onSubmit }: Props) {
    const [firstName, setFirstName] = useState(initial?.first_name ?? '');
    const [lastName, setLastName] = useState(initial?.last_name ?? '');
    const [email, setEmail] = useState(initial?.email ?? '');
    const [phone, setPhone] = useState(initial?.phone ?? '');
    const [city, setCity] = useState(initial?.city ?? '');
    const [experience, setExperience] = useState(String(initial?.experience_years ?? 0));
    const [bio, setBio] = useState(initial?.bio ?? '');
    const [motivation, setMotivation] = useState(initial?.motivation ?? '');
    const [specialties, setSpecialties] = useState((initial?.specialties ?? []).join(', '));
    const [languages, setLanguages] = useState((initial?.languages ?? []).join(', '));
    const [timezone, setTimezone] = useState(initial?.timezone ?? 'Europe/Moscow');
    const [hourlyRate, setHourlyRate] = useState(String(initial?.hourly_rate ?? 0));
    const [consent, setConsent] = useState(false);

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        await onSubmit({
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            email: email.trim(),
            phone: phone.trim(),
            city: city.trim(),
            experience_years: Number(experience) || 0,
            bio: bio.trim(),
            motivation: motivation.trim(),
            specialties: splitList(specialties),
            languages: splitList(languages),
            timezone: timezone.trim() || 'Europe/Moscow',
            hourly_rate: Number(hourlyRate) || 0,
            consent,
        });
    };

    return (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {error && <div style={{ color: '#b00020', background: '#fdecef', padding: '10px', borderRadius: '6px' }}>{error}</div>}

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 220px' }}>
                    <label style={labelStyle}>Имя *</label>
                    <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} style={inputStyle} />
                </div>
                <div style={{ flex: '1 1 220px' }}>
                    <label style={labelStyle}>Фамилия *</label>
                    <input required value={lastName} onChange={(e) => setLastName(e.target.value)} style={inputStyle} />
                </div>
            </div>

            <div>
                <label style={labelStyle}>Email для тренерского аккаунта *</label>
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
                <div style={{ color: '#6c757d', fontSize: '13px', marginTop: '6px' }}>
                    Если у вас уже есть студенческий аккаунт, укажите другой email — тренерский аккаунт будет отдельным.
                </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 220px' }}>
                    <label style={labelStyle}>Телефон</label>
                    <input value={phone} onChange={(e) => setPhone(e.target.value)} style={inputStyle} />
                </div>
                <div style={{ flex: '1 1 220px' }}>
                    <label style={labelStyle}>Город</label>
                    <input value={city} onChange={(e) => setCity(e.target.value)} style={inputStyle} />
                </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 160px' }}>
                    <label style={labelStyle}>Опыт, лет</label>
                    <input type="number" min="0" max="80" value={experience} onChange={(e) => setExperience(e.target.value)} style={inputStyle} />
                </div>
                <div style={{ flex: '1 1 160px' }}>
                    <label style={labelStyle}>Ставка в час, ₽</label>
                    <input type="number" min="0" step="1" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} style={inputStyle} />
                </div>
                <div style={{ flex: '1 1 160px' }}>
                    <label style={labelStyle}>Часовой пояс</label>
                    <input value={timezone} onChange={(e) => setTimezone(e.target.value)} style={inputStyle} />
                </div>
            </div>

            <div>
                <label style={labelStyle}>О себе *</label>
                <textarea required rows={5} value={bio} onChange={(e) => setBio(e.target.value)} style={{ ...inputStyle, resize: 'vertical' }} />
            </div>

            <div>
                <label style={labelStyle}>Почему хотите тренировать на Padel AI</label>
                <textarea rows={3} value={motivation} onChange={(e) => setMotivation(e.target.value)} style={{ ...inputStyle, resize: 'vertical' }} />
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 260px' }}>
                    <label style={labelStyle}>Специализации (через запятую)</label>
                    <input value={specialties} onChange={(e) => setSpecialties(e.target.value)} placeholder="technique, tactics, physical" style={inputStyle} />
                </div>
                <div style={{ flex: '1 1 260px' }}>
                    <label style={labelStyle}>Языки (через запятую)</label>
                    <input value={languages} onChange={(e) => setLanguages(e.target.value)} placeholder="ru, en, es" style={inputStyle} />
                </div>
            </div>

            <div style={{ background: '#f8f9fa', border: '1px solid #dee2e6', borderRadius: '8px', padding: '14px' }}>
                <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', cursor: 'pointer' }}>
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: '4px' }} />
                    <span style={{ fontSize: '14px', lineHeight: 1.5 }}>
                        Я согласен на обработку персональных данных для рассмотрения заявки. Данные отклонённых и отозванных заявок хранятся 12 месяцев, документы — 12 месяцев после решения. Версия согласия: 2026-11-01.
                    </span>
                </label>
            </div>

            <button
                type="submit"
                disabled={submitting || !consent}
                style={{ padding: '12px', fontSize: '16px', background: consent ? '#007bff' : '#9ec5fe', color: '#fff', border: 'none', borderRadius: '6px', cursor: consent ? 'pointer' : 'not-allowed' }}
            >
                {submitting ? 'Отправляем...' : submitLabel}
            </button>
        </form>
    );
}

function splitList(value: string): string[] {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
}
