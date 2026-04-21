"use client";
import { useState, useEffect, createContext, useContext, useCallback } from 'react';

const AuthContext = createContext(null);

/**
 * AuthProvider — uses HttpOnly cookie-based session.
 * Calls /api/auth/me with no Authorization header (cookie is sent automatically).
 * Also calls /api/auth/refresh on 401 to silently rotate the access token.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    try {
      let res = await fetch('/api/auth/me', { credentials: 'same-origin' });

      // If expired, try to refresh the token silently
      if (res.status === 401) {
        const refreshRes = await fetch('/api/auth/refresh', {
          method: 'POST',
          credentials: 'same-origin',
        });
        if (refreshRes.ok) {
          // Retry with the new access token now set as a cookie
          res = await fetch('/api/auth/me', { credentials: 'same-origin' });
        } else {
          // Refresh also failed — user is logged out
          setUser(null);
          setLoading(false);
          return;
        }
      }

      if (res.ok) {
        setUser(await res.json());
      } else {
        setUser(null);
      }
    } catch (err) {
      console.error('Auth fetch error:', err);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const login = () => {
    // After login, the server sets the cookie. Just refresh user state.
    fetchUser();
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch (e) {
      console.warn('Logout request failed:', e);
    }
    setUser(null);
    window.location.href = '/';
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser: fetchUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
