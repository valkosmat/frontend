import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { drawAnnotations } from './annotation';
import type { AnnotationItem, AnnotationTool } from './annotation';

interface AnnotationModalProps {
    src: string;
    time: number;
    mode: 'edit' | 'view';
    initialItems?: AnnotationItem[];
    onSave?: (items: AnnotationItem[], time: number) => Promise<void> | void;
    onClose: () => void;
}

const TOOLS: { id: AnnotationTool; label: string }[] = [
    { id: 'arrow', label: 'Стрелка' },
    { id: 'rect', label: 'Прямоугольник' },
    { id: 'free', label: 'Кисть' },
    { id: 'text', label: 'Текст' },
];

const COLORS = ['#ff0000', '#00ff00', '#ffff00', '#00bfff', '#ffffff', '#000000'];

const toPoint = (
    event: ReactPointerEvent<HTMLCanvasElement>,
    canvas: HTMLCanvasElement,
): [number, number] | null => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return [
        Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
        Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    ];
};

export function AnnotationModal({ src, time, mode, initialItems, onSave, onClose }: AnnotationModalProps) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const backgroundRef = useRef<HTMLImageElement | null>(null);

    const [size, setSize] = useState<{ w: number; h: number } | null>(null);
    const [ready, setReady] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [items, setItems] = useState<AnnotationItem[]>(initialItems || []);
    const [draft, setDraft] = useState<AnnotationItem | null>(null);
    const [tool, setTool] = useState<AnnotationTool>('arrow');
    const [color, setColor] = useState(COLORS[0]);
    const [thickness, setThickness] = useState(4);
    const [undoStack, setUndoStack] = useState<AnnotationItem[][]>([]);
    const [redoStack, setRedoStack] = useState<AnnotationItem[][]>([]);
    const [saving, setSaving] = useState(false);

    // Захват кадра из видео в фоновое изображение.
    useEffect(() => {
        let cancelled = false;
        setReady(false);
        setError(null);
        setSize(null);
        backgroundRef.current = null;

        const video = document.createElement('video');
        video.crossOrigin = 'anonymous';
        video.preload = 'auto';
        video.muted = true;
        video.playsInline = true;
        video.src = src;

        const finish = () => {
            if (cancelled) return;
            const w = video.videoWidth;
            const h = video.videoHeight;
            if (!w || !h) {
                setError('Не удалось получить кадр видео');
                return;
            }
            const capture = document.createElement('canvas');
            capture.width = w;
            capture.height = h;
            const ctx = capture.getContext('2d');
            if (!ctx) {
                setError('Canvas недоступен');
                return;
            }
            try {
                ctx.drawImage(video, 0, 0, w, h);
            } catch {
                setError('Не удалось захватить кадр (проверьте CORS видео)');
                return;
            }
            const img = new Image();
            img.onload = () => {
                if (cancelled) return;
                backgroundRef.current = img;
                setSize({ w, h });
                setReady(true);
            };
            img.onerror = () => {
                if (!cancelled) setError('Не удалось подготовить кадр');
            };
            img.src = capture.toDataURL('image/png');
        };

        const onLoaded = () => {
            if (cancelled) return;
            const target = Math.max(0, Math.min(time, video.duration || time));
            if (Math.abs(video.currentTime - target) < 0.05) {
                finish();
                return;
            }
            try {
                video.currentTime = target;
            } catch {
                finish();
            }
        };
        const onSeeked = () => finish();

        video.addEventListener('loadeddata', onLoaded);
        video.addEventListener('seeked', onSeeked);
        video.load();

        return () => {
            cancelled = true;
            video.removeEventListener('loadeddata', onLoaded);
            video.removeEventListener('seeked', onSeeked);
            video.src = '';
        };
    }, [src, time]);

    useLayoutEffect(() => {
        if (!ready || !size) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = size.w;
        canvas.height = size.h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, size.w, size.h);
        if (backgroundRef.current) {
            ctx.drawImage(backgroundRef.current, 0, 0, size.w, size.h);
        }
        drawAnnotations(ctx, items, size.w, size.h);
        if (draft) {
            drawAnnotations(ctx, [draft], size.w, size.h);
        }
    }, [ready, size, items, draft]);

    const commit = (next: AnnotationItem[]) => {
        setUndoStack(prev => [...prev, items]);
        setRedoStack([]);
        setItems(next);
    };

    const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
        if (mode !== 'edit') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const point = toPoint(event, canvas);
        if (!point) return;
        canvas.setPointerCapture(event.pointerId);

        const widthNorm = Math.max(0.001, Math.min(0.5, thickness / 800));

        if (tool === 'text') {
            const text = window.prompt('Текст разметки');
            if (text && text.trim()) {
                commit([...items, {
                    tool: 'text',
                    color,
                    width: widthNorm,
                    at: point,
                    text: text.trim(),
                    size: 0.035,
                }]);
            }
            return;
        }

        if (tool === 'free') {
            setDraft({ tool: 'free', color, width: widthNorm, points: [point] });
            return;
        }

        setDraft({ tool, color, width: widthNorm, from: point, to: point });
    };

    const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
        if (mode !== 'edit' || !draft) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const point = toPoint(event, canvas);
        if (!point) return;
        if (draft.tool === 'free') {
            setDraft({ ...draft, points: [...(draft.points || []), point] });
        } else {
            setDraft({ ...draft, to: point });
        }
    };

    const finishDraft = () => {
        if (!draft) return;
        let valid = false;
        if (draft.tool === 'free') {
            valid = (draft.points?.length || 0) > 1;
        } else if (draft.from && draft.to) {
            valid = Math.abs(draft.from[0] - draft.to[0]) > 0.005 || Math.abs(draft.from[1] - draft.to[1]) > 0.005;
        }
        if (valid) {
            commit([...items, draft]);
        }
        setDraft(null);
    };

    const handleUndo = () => {
        if (!undoStack.length) return;
        const previous = undoStack[undoStack.length - 1];
        setRedoStack(prev => [...prev, items]);
        setItems(previous);
        setUndoStack(prev => prev.slice(0, -1));
    };

    const handleRedo = () => {
        if (!redoStack.length) return;
        const next = redoStack[redoStack.length - 1];
        setUndoStack(prev => [...prev, items]);
        setItems(next);
        setRedoStack(prev => prev.slice(0, -1));
    };

    const handleSave = async () => {
        if (!onSave) return;
        setSaving(true);
        try {
            await onSave(items, time);
            onClose();
        } catch (err) {
            console.error(err);
            alert('Не удалось сохранить разметку');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0,0,0,0.75)',
                zIndex: 1000,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px',
            }}
            onClick={onClose}
        >
            <div
                style={{
                    background: '#fff',
                    borderRadius: '12px',
                    width: '100%',
                    maxWidth: '980px',
                    maxHeight: '95vh',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                }}
                onClick={e => e.stopPropagation()}
            >
                <div style={{ padding: '14px 18px', borderBottom: '1px solid #dee2e6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontWeight: '600', fontSize: '16px' }}>
                        {mode === 'edit' ? 'Разметка кадра' : 'Разметка тренера'}
                        <span style={{ marginLeft: '10px', fontSize: '12px', color: '#6c757d', fontWeight: '400' }}>
                            {time.toFixed(1)} сек
                        </span>
                    </div>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#6c757d' }}>
                        ×
                    </button>
                </div>

                {mode === 'edit' && (
                    <div style={{ padding: '10px 18px', borderBottom: '1px solid #dee2e6', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                        <div style={{ display: 'flex', gap: '4px' }}>
                            {TOOLS.map(t => (
                                <button
                                    key={t.id}
                                    onClick={() => setTool(t.id)}
                                    style={{
                                        padding: '6px 12px',
                                        border: `1px solid ${tool === t.id ? '#007bff' : '#ced4da'}`,
                                        background: tool === t.id ? '#e7f1ff' : '#fff',
                                        color: tool === t.id ? '#007bff' : '#333',
                                        borderRadius: '6px',
                                        cursor: 'pointer',
                                        fontSize: '13px',
                                        fontWeight: tool === t.id ? '600' : '400',
                                    }}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                            {COLORS.map(c => (
                                <button
                                    key={c}
                                    onClick={() => setColor(c)}
                                    title={c}
                                    style={{
                                        width: '22px',
                                        height: '22px',
                                        borderRadius: '50%',
                                        background: c,
                                        border: color === c ? '2px solid #007bff' : '1px solid #ced4da',
                                        cursor: 'pointer',
                                        padding: 0,
                                    }}
                                />
                            ))}
                        </div>

                        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#495057' }}>
                            Толщина
                            <input
                                type="range"
                                min={1}
                                max={12}
                                value={thickness}
                                onChange={e => setThickness(Number(e.target.value))}
                            />
                        </label>

                        <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px' }}>
                            <button onClick={handleUndo} disabled={!undoStack.length} style={secondaryBtn(!undoStack.length)}>
                                Отменить
                            </button>
                            <button onClick={handleRedo} disabled={!redoStack.length} style={secondaryBtn(!redoStack.length)}>
                                Вернуть
                            </button>
                            <button
                                onClick={() => { if (items.length) commit([]); }}
                                disabled={!items.length}
                                style={secondaryBtn(!items.length)}
                            >
                                Очистить
                            </button>
                        </div>
                    </div>
                )}

                <div style={{ padding: '16px', overflow: 'auto', background: '#212529', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {error ? (
                        <div style={{ color: '#ffc107', padding: '40px', textAlign: 'center' }}>{error}</div>
                    ) : !ready || !size ? (
                        <div style={{ color: '#adb5bd', padding: '40px' }}>Подготовка кадра...</div>
                    ) : (
                        <canvas
                            ref={canvasRef}
                            onPointerDown={handlePointerDown}
                            onPointerMove={handlePointerMove}
                            onPointerUp={finishDraft}
                            onPointerCancel={finishDraft}
                            style={{
                                maxWidth: '100%',
                                maxHeight: '62vh',
                                width: 'auto',
                                height: 'auto',
                                display: 'block',
                                cursor: mode === 'edit' ? (tool === 'text' ? 'text' : 'crosshair') : 'default',
                                touchAction: 'none',
                                background: '#000',
                            }}
                        />
                    )}
                </div>

                <div style={{ padding: '12px 18px', borderTop: '1px solid #dee2e6', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                    <button onClick={onClose} style={secondaryBtn(false)}>
                        {mode === 'edit' ? 'Отмена' : 'Закрыть'}
                    </button>
                    {mode === 'edit' && (
                        <button
                            onClick={handleSave}
                            disabled={saving || !ready || items.length === 0}
                            style={{
                                padding: '8px 20px',
                                background: saving || !ready || items.length === 0 ? '#6c757d' : '#28a745',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: saving || !ready || items.length === 0 ? 'not-allowed' : 'pointer',
                                fontSize: '14px',
                                fontWeight: '600',
                            }}
                        >
                            {saving ? 'Сохранение...' : 'Сохранить разметку'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

function secondaryBtn(disabled: boolean) {
    return {
        padding: '6px 12px',
        background: '#fff',
        color: disabled ? '#adb5bd' : '#495057',
        border: '1px solid #ced4da',
        borderRadius: '6px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontSize: '13px',
    } as const;
}
