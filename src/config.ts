export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
export const S3_PUBLIC_URL = (import.meta.env.VITE_S3_PUBLIC_URL || 'http://localhost:9000').replace(/\/+$/, '');
export const S3_BUCKET = (import.meta.env.VITE_S3_BUCKET || 'padel-video-bucket').replace(/^\/+|\/+$/g, '');

export function s3PublicUrl(key: string): string {
    const objectKey = key.replace(/^\/+/, '');
    return `${S3_PUBLIC_URL}/${S3_BUCKET}/${objectKey}`;
}
