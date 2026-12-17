
import { createContext, useContext, useState } from 'react';
import api from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ridenowUser')) || null;
    } catch {
      localStorage.removeItem('ridenowUser');
      return null;
    }
  });

  const updateUser = (updatedData) => {
    setUser((previousUser) => {
      const updatedUser = {
        ...previousUser,
        ...updatedData
      };

      localStorage.setItem(
        'ridenowUser',
        JSON.stringify(updatedUser)
      );

      return updatedUser;
    });
  };

  const login = async (email, password) => {
    const response = await api.post('/auth/login', {
      email,
      password
    });

    const userData = response.data.data;

    localStorage.setItem('ridenowUser', JSON.stringify(userData));
    setUser(userData);

    return userData;
  };

  const register = async (name, email, password, phone) => {
    const response = await api.post('/auth/register', {
      name,
      email,
      password,
      phone
    });

    const userData = response.data.data;

    localStorage.setItem('ridenowUser', JSON.stringify(userData));
    setUser(userData);

    return userData;
  };

  const logout = () => {
    localStorage.removeItem('ridenowUser');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        updateUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
