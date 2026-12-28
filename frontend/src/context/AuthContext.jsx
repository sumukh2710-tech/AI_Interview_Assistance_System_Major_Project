import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import api from '../services/api';
import { auth as firebaseAuth, isFirebaseConfigured } from '../services/firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('cia_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setProfile(data.profile);
    } catch (_err) {
      localStorage.removeItem('cia_token');
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const register = async (payload) => {
    if (isFirebaseConfigured && firebaseAuth) {
      const cred = await createUserWithEmailAndPassword(firebaseAuth, payload.email, payload.password);
      const idToken = await cred.user.getIdToken();
      localStorage.setItem('cia_token', idToken);
      const { data } = await api.post('/auth/firebase-sync', {
        fullName: payload.fullName,
        targetRole: payload.targetRole,
        applyingTrack: payload.applyingTrack,
        preferredDomain: payload.preferredDomain,
        experienceLevel: payload.experienceLevel,
      });
      setUser(data.user);
      setProfile(data.profile);
      return data;
    }

    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('cia_token', data.token);
    setUser(data.user);
    setProfile(data.profile);
    return data;
  };

  const login = async (email, password) => {
    if (isFirebaseConfigured && firebaseAuth) {
      try {
        const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
        const idToken = await cred.user.getIdToken();
        localStorage.setItem('cia_token', idToken);
        const { data } = await api.post('/auth/firebase-sync', {});
        setUser(data.user);
        setProfile(data.profile);
        return data;
      } catch (fbErr) {
        // If user exists in backend local auth (e.g., seeded admin), try backend login
        const { data } = await api.post('/auth/login', { email, password });
        localStorage.setItem('cia_token', data.token);
        setUser(data.user);
        setProfile(data.profile);
        return data;
      }
    }

    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('cia_token', data.token);
    setUser(data.user);
    setProfile(data.profile);
    return data;
  };

  const resetPassword = async (email) => {
    if (isFirebaseConfigured && firebaseAuth) {
      await sendPasswordResetEmail(firebaseAuth, email);
      return { message: 'Password reset email sent. Check your inbox.' };
    }
    throw new Error('Password reset requires Firebase Authentication to be configured in frontend/.env.');
  };

  const logout = async () => {
    try {
      if (isFirebaseConfigured && firebaseAuth) {
        await firebaseSignOut(firebaseAuth);
      }
    } catch (_ignore) {
      // ignore
    }
    localStorage.removeItem('cia_token');
    setUser(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    const { data } = await api.get('/auth/me');
    setUser(data.user);
    setProfile(data.profile);
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        register,
        login,
        resetPassword,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
