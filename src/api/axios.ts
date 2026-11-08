import axios from 'axios';
import { API_BASE_URL } from '../config';

// Все запросы летят строго на API Gateway
export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Перехватчик (Interceptor) для добавления JWT-токена к каждому защищенному запросу
apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);