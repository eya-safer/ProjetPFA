import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../api/client';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const storedUser = await AsyncStorage.getItem('user');
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
      } catch (error) {
        console.error('Error loading stored user:', error);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await apiClient.post('/users/login', {
        email: email.trim().toLowerCase(),
        password: password
      }, {
        expectedStatuses: [400, 401]
      });

      const foundUser = response.data;
      setUser(foundUser);
      await AsyncStorage.setItem('user', JSON.stringify(foundUser));
      return { success: true };
    } catch (error) {
      if (error.response && error.response.status === 401) {
        return { success: false, message: error.response.data?.error || 'Identifiants incorrects.' };
      }
      if (error.response && error.response.status === 400) {
        return { success: false, message: error.response.data?.error || 'Champs invalides.' };
      }
      console.error(error);
      return { success: false, message: 'Connexion echouee. Verifiez le backend local.' };
    }
  };

  const register = async (name, email, password) => {
    try {
      const response = await apiClient.post('/users', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: password
      }, {
        expectedStatuses: [400, 409]
      });

      const newUser = response.data;
      setUser(newUser);
      await AsyncStorage.setItem('user', JSON.stringify(newUser));
      return { success: true };
    } catch (error) {
      if (error.response && (error.response.status === 400 || error.response.status === 409)) {
        return { success: false, message: error.response.data?.error || 'Informations invalides.' };
      }
      console.error(error);
      return { success: false, message: 'Erreur lors de l\'inscription.' };
    }
  };

  const logout = async () => {
    setUser(null);
    await AsyncStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
