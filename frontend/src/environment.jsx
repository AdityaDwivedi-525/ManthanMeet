const api=import.meta.env.VITE_API_URL||(import.meta.env.PROD?'https://manthanmeetbackend.onrender.com':'http://127.0.0.1:8080');
export default api.replace(/\/+$/,'');
