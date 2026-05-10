import axios from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const getBaseUrl = () => {
    const configuredUrl = process.env.EXPO_PUBLIC_API_URL;
    if (configuredUrl) {
        return configuredUrl;
    }

    if (Platform.OS === 'android') {
        return 'http://10.190.1.237:8082/api';
    }

    return 'http://10.190.1.237:8082/api';
};

export const BASE_URL = getBaseUrl();

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    
    'Accept': 'application/json',
  },
  timeout: 120000,
});

apiClient.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => Promise.reject(error)
);

apiClient.interceptors.response.use(
  response => response,
  error => {
    const expectedStatuses = error.config?.expectedStatuses || [];
    const status = error.response?.status;

    if (!expectedStatuses.includes(status)) {
      console.error('API Error:', error.message);
      if(error.response) {
         console.error('Response details:', error.response.data);
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
