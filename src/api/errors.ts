import axios from 'axios';

interface ErrorBody {
    error?: string;
    message?: string;
}

export interface ApiErrorInfo {
    status?: number;
    code?: string;
    message?: string;
}

export function getApiError(err: unknown): ApiErrorInfo {
    if (!axios.isAxiosError(err)) {
        return {};
    }
    const data = err.response?.data as ErrorBody | undefined;
    return {
        status: err.response?.status,
        code: data?.error,
        message: data?.message,
    };
}
