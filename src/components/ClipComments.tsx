import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../api/axios';

export interface ClipComment {
    id: number;
    clip_id: number;
    coach_id: number;
    time_seconds: number;
    text: string;
    type: string;
    created_at: string;
    updated_at: string;
    coach_name?: string;
}

interface ClipCommentsProps {
    orderId: number;
    clipId: number;
    editable?: boolean;
}

const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export function ClipComments({ orderId, clipId, editable = false }: ClipCommentsProps) {
    const [comments, setComments] = useState<ClipComment[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [newText, setNewText] = useState('');
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editingText, setEditingText] = useState('');
    const [currentUserId] = useState(() => parseInt(localStorage.getItem('user_id') || '0'));
    const [open, setOpen] = useState(false);

    const baseUrl = editable
        ? `/api/v1/coach/orders/${orderId}/clips/${clipId}/comments`
        : `/api/v1/orders/${orderId}/clips/${clipId}/comments`;

    const fetchComments = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await apiClient.get(baseUrl);
            setComments(res.data.comments || []);
        } catch (err) {
            console.error(err);
            setError('Не удалось загрузить комментарии');
        } finally {
            setLoading(false);
        }
    }, [baseUrl]);

    useEffect(() => {
        fetchComments();
    }, [fetchComments]);

    const handleCreate = async () => {
        const text = newText.trim();
        if (!text) return;
        setSaving(true);
        try {
            await apiClient.post(baseUrl, { text, time_seconds: 0 });
            setNewText('');
            await fetchComments();
            setOpen(true);
        } catch (err) {
            console.error(err);
            alert('Ошибка добавления комментария');
        } finally {
            setSaving(false);
        }
    };

    const handleUpdate = async (commentId: number) => {
        const text = editingText.trim();
        if (!text) return;
        setSaving(true);
        try {
            await apiClient.put(`${baseUrl}/${commentId}`, { text });
            setEditingId(null);
            setEditingText('');
            await fetchComments();
        } catch (err) {
            console.error(err);
            alert('Ошибка редактирования комментария');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (commentId: number) => {
        if (!confirm('Удалить комментарий?')) return;
        setSaving(true);
        try {
            await apiClient.delete(`${baseUrl}/${commentId}`);
            await fetchComments();
        } catch (err) {
            console.error(err);
            alert('Ошибка удаления комментария');
        } finally {
            setSaving(false);
        }
    };

    const count = comments.length;

    return (
        <div style={{ marginTop: '10px', borderTop: '1px solid #dee2e6', paddingTop: '8px' }}>
            <button
                onClick={() => setOpen(v => !v)}
                style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    color: '#007bff',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: '600',
                }}
            >
                {open ? '▼' : '▶'} Комментарии ({count})
            </button>

            {open && (
                <div style={{ marginTop: '8px' }}>
                    {loading && <div style={{ fontSize: '12px', color: '#6c757d' }}>Загрузка...</div>}
                    {error && <div style={{ fontSize: '12px', color: '#dc3545' }}>{error}</div>}

                    {!loading && count === 0 && (
                        <div style={{ fontSize: '12px', color: '#6c757d', marginBottom: '8px' }}>
                            Комментариев пока нет
                        </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {comments.map(comment => (
                            <div
                                key={comment.id}
                                style={{
                                    background: '#f8f9fa',
                                    border: '1px solid #e9ecef',
                                    borderRadius: '6px',
                                    padding: '8px 10px',
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                                    <div style={{ fontSize: '11px', color: '#6c757d', fontWeight: '600' }}>
                                        {comment.coach_name || `Тренер #${comment.coach_id}`}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#adb5bd' }}>{formatDate(comment.created_at)}</div>
                                </div>

                                {editingId === comment.id ? (
                                    <div style={{ marginTop: '6px' }}>
                                        <textarea
                                            value={editingText}
                                            onChange={e => setEditingText(e.target.value)}
                                            rows={3}
                                            style={{
                                                width: '100%',
                                                padding: '6px',
                                                border: '1px solid #ced4da',
                                                borderRadius: '4px',
                                                fontSize: '13px',
                                                fontFamily: 'inherit',
                                                resize: 'vertical',
                                            }}
                                        />
                                        <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                                            <button
                                                onClick={() => handleUpdate(comment.id)}
                                                disabled={saving || !editingText.trim()}
                                                style={buttonStyle('#28a745')}
                                            >
                                                Сохранить
                                            </button>
                                            <button
                                                onClick={() => { setEditingId(null); setEditingText(''); }}
                                                style={buttonStyle('#6c757d')}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <div style={{ fontSize: '13px', color: '#333', marginTop: '4px', whiteSpace: 'pre-wrap' }}>
                                            {comment.text}
                                        </div>
                                        {editable && comment.coach_id === currentUserId && (
                                            <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                                                <button
                                                    onClick={() => { setEditingId(comment.id); setEditingText(comment.text); }}
                                                    style={buttonStyle('#007bff')}
                                                >
                                                    Изменить
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(comment.id)}
                                                    style={buttonStyle('#dc3545')}
                                                >
                                                    Удалить
                                                </button>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        ))}
                    </div>

                    {editable && (
                        <div style={{ marginTop: '8px' }}>
                            <textarea
                                value={newText}
                                onChange={e => setNewText(e.target.value)}
                                rows={2}
                                placeholder="Комментарий к клипу..."
                                style={{
                                    width: '100%',
                                    padding: '6px',
                                    border: '1px solid #ced4da',
                                    borderRadius: '4px',
                                    fontSize: '13px',
                                    fontFamily: 'inherit',
                                    resize: 'vertical',
                                }}
                            />
                            <button
                                onClick={handleCreate}
                                disabled={saving || !newText.trim()}
                                style={{ ...buttonStyle('#28a745'), marginTop: '6px' }}
                            >
                                {saving ? 'Сохранение...' : 'Добавить комментарий'}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function buttonStyle(background: string) {
    return {
        padding: '4px 10px',
        background,
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '12px',
    } as const;
}
