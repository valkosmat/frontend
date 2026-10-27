export type AnnotationTool = 'arrow' | 'rect' | 'free' | 'text';

export interface AnnotationItem {
    tool: AnnotationTool;
    color: string;
    width: number;
    from?: [number, number];
    to?: [number, number];
    points?: [number, number][];
    at?: [number, number];
    text?: string;
    size?: number;
}

export interface AnnotationPayload {
    items: AnnotationItem[];
}

export const isAnnotationPayload = (value: unknown): value is AnnotationPayload => {
    if (!value || typeof value !== 'object') return false;
    const items = (value as AnnotationPayload).items;
    return Array.isArray(items) && items.length > 0;
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export const toNormalized = (value: number) => clamp01(value);

export function drawAnnotations(
    ctx: CanvasRenderingContext2D,
    items: AnnotationItem[],
    width: number,
    height: number,
): void {
    for (const item of items) {
        ctx.save();
        ctx.strokeStyle = item.color || '#ff0000';
        ctx.fillStyle = item.color || '#ff0000';
        ctx.lineWidth = Math.max(1, (item.width || 0.004) * width);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        switch (item.tool) {
            case 'arrow': {
                if (!item.from || !item.to) break;
                const x1 = item.from[0] * width;
                const y1 = item.from[1] * height;
                const x2 = item.to[0] * width;
                const y2 = item.to[1] * height;
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();

                const angle = Math.atan2(y2 - y1, x2 - x1);
                const head = Math.max(8, ctx.lineWidth * 4);
                ctx.beginPath();
                ctx.moveTo(x2, y2);
                ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
                ctx.moveTo(x2, y2);
                ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
                ctx.stroke();
                break;
            }
            case 'rect': {
                if (!item.from || !item.to) break;
                const x = Math.min(item.from[0], item.to[0]) * width;
                const y = Math.min(item.from[1], item.to[1]) * height;
                const w = Math.abs(item.to[0] - item.from[0]) * width;
                const h = Math.abs(item.to[1] - item.from[1]) * height;
                ctx.strokeRect(x, y, w, h);
                break;
            }
            case 'free': {
                if (!item.points || item.points.length < 2) break;
                ctx.beginPath();
                ctx.moveTo(item.points[0][0] * width, item.points[0][1] * height);
                for (let i = 1; i < item.points.length; i++) {
                    ctx.lineTo(item.points[i][0] * width, item.points[i][1] * height);
                }
                ctx.stroke();
                break;
            }
            case 'text': {
                if (!item.at || !item.text) break;
                const size = Math.max(12, (item.size || 0.035) * width);
                ctx.font = `600 ${size}px sans-serif`;
                ctx.textBaseline = 'top';
                ctx.fillText(item.text, item.at[0] * width, item.at[1] * height);
                break;
            }
            default:
                break;
        }
        ctx.restore();
    }
}
