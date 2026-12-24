import { useEffect, useMemo, useState } from 'react';
import api, { setCsrfToken } from '../utils/api';
import toast from 'react-hot-toast';
import { AuthContext } from './AuthContextValue';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get('/auth/me')
      .then((response) => {
        if (active) {
          setCsrfToken(response.data.csrfToken);
          setUser(response.data.user);
        }
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (email, password, mfaToken) => {
    try {
      const response = await api.post('/auth/login', { email, password, mfaToken });
      setCsrfToken(response.data.csrfToken);
      setUser(response.data.user);
      toast.success(`Welcome back, ${response.data.user.name}!`);
      return { success: true };
    } catch (error) {
      if (error.response?.data?.mfaRequired) {
        return { success: false, mfaRequired: true };
      }
      toast.error(error.response?.data?.message || 'Login failed. Please check your credentials.');
      return { success: false };
    }
  };

  const register = async (name, email, password, role) => {
    try {
      const response = await api.post('/auth/register', { name, email, password, role });
      setCsrfToken(response.data.csrfToken);
      setUser(response.data.user);
      toast.success('Account created successfully!');
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed.');
      return false;
    }
  };

  const updateUserData = (updatedFields) => {
    setUser((previous) => previous ? { ...previous, ...updatedFields } : null);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
      setCsrfToken(null);
      setUser(null);
      toast.success('Logged out successfully.');
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not log out. Please try again.');
      return false;
    }
  };

  const value = useMemo(() => ({
    user,
    loading,
    login,
    register,
    updateUserData,
    logout
  }), [user, loading]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
