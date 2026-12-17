
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Automatically attach login token to protected API requests
api.interceptors.request.use((config) => {
  const storedUser = localStorage.getItem('ridenowUser');

  if (storedUser) {
    try {
      const user = JSON.parse(storedUser);

      if (user.token) {
        config.headers.Authorization = `Bearer ${user.token}`;
      }
    } catch {
      localStorage.removeItem('ridenowUser');
    }
  }

  return config;
});

export default api;
