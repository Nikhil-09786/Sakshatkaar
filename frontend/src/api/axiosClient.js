import axios from 'axios';

const axiosClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'https://sakshatkaar.onrender.com',
    headers: { 'Content-Type': 'application/json' },
});

// Sends the login token with every request.
axiosClient.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// A token lasts two days. When it runs out, go back to the login page instead of showing a broken one.
axiosClient.interceptors.response.use(undefined, (error) => {
    if (error.response?.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.assign('/?expired=1');
    }
    return Promise.reject(error);
});

/** The server's own message, or a plain one when there was no reply. */
export const getErrorMessage = (error) => (
    error.response?.data?.message || 'Can\'t reach the server. Check your internet connection and try again.'
);

export default axiosClient;
