import axios from 'axios';

const DataService = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api/`,
  timeout: 10000,
  headers: {
    Accept: 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
});

export default DataService;
