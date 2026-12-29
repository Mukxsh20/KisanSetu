import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { authApi } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const generation = useRef(0);

  useEffect(() => {
    localStorage.removeItem('kisan_token');
    localStorage.removeItem('kisan_user');
    const current = ++generation.current;
    const expired = () => {
      generation.current++;
      setUser(null);
      setLoading(false);
    };
    window.addEventListener('session-expired', expired);
    authApi.getMe().then(({ data }) => {
      if (current === generation.current) setUser(data.user);
    }).catch(() => {}).finally(() => setLoading(false));
    return () => {
      generation.current++;
      window.removeEventListener('session-expired', expired);
    };
  }, []);

  const signIn = async request => {
    const { data } = await request;
    generation.current++;
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
      generation.current++;
      setUser(null);
      return true;
    } catch {
      window.alert('Sign out failed. Please reconnect and try again.');
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{
      user, loading, logout, updateUser: setUser,
      login: (identifier, password) => signIn(authApi.login({ identifier, password })),
      register: data => signIn(authApi.register(data)),
      isAuthenticated: !!user,
      isFarmer: user?.role === 'farmer',
      isBuyer: ['buyer', 'consumer'].includes(user?.role),
      isAdmin: user?.role === 'admin',
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
