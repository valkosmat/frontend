import { useEffect, useRef } from 'react';
import { drawAnnotations } from './annotation';
import type { AnnotationItem } from './annotation';

interface AnnotationPreviewProps {
    items: AnnotationItem[];
}

export function AnnotationPreview({ items }: AnnotationPreviewProps) {
    const ref = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const { width, height } = canvas;
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = '#1c1c1c';
        ctx.fillRect(0, 0, width, height);
        drawAnnotations(ctx, items, width, height);
    }, [items]);

    return (
        <canvas
            ref={ref}
            width={320}
            height={180}
            style={{ width: '100%', height: 'auto', borderRadius: '6px', background: '#1c1c1c', display: 'block' }}
        />
    );
}
