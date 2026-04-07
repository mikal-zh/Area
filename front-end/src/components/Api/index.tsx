import axios, {
    type AxiosInstance,
    type AxiosRequestConfig,
    type AxiosResponse
} from 'axios';

const Api: AxiosInstance = axios.create({
    baseURL: import.meta.env.VITE_BACKEND_ADDRESS,
    withCredentials: true,
    headers: {
        'ngrok-skip-browser-warning': true,
        'Content-Type': 'application/json',
    },
    timeout: 10000,
});

let isRefreshing = false;
let failedQueue: {
    resolve: (value?: any) => void;
    reject: (reason?: any) => void;
    config: AxiosRequestConfig
}[] = [];
let onLogout = () => {};

const processQueue = (error: any | null) => {
    failedQueue.forEach(prom => {
        if (error) {
            prom.reject(error);
        } else {
            prom.resolve(Api(prom.config as AxiosRequestConfig));
        }
    });
    failedQueue = [];
};

export const setLogoutHandler = (callback: () => void) => {
    onLogout = callback;
};

Api.interceptors.response.use(
    (response: AxiosResponse) => response,
    async (error) => {
        const originalRequest = error.config as AxiosRequestConfig | undefined;
        const status = error.response ? error.response.status : null;

        if (status === 401) {
            if (originalRequest?.url === '/refresh') {
                onLogout();
                return Promise.reject(error);
            }

            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject, config: originalRequest! });
                });
            }

            isRefreshing = true;

            try {
                const res = await Api.post('/refresh');

                if (res.status === 200 && res.data.newToken) {
                    isRefreshing = false;
                    processQueue(null);
                    return Api(originalRequest!);
                } else {
                    isRefreshing = false;
                    onLogout();
                    return Promise.reject(error);
                }
            } catch (refreshError) {
                isRefreshing = false;
                processQueue(refreshError);
                onLogout();
                return Promise.reject(refreshError);
            }
        }
        return Promise.reject(error);
    }
);

export default Api;