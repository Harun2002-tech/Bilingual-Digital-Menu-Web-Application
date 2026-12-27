import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { supabase } from '@/lib/supabase';
import { AdminApiError, callAdminApi } from '@/lib/adminApi';

export type AdminLoginError = 'invalid' | 'not_admin' | 'network';

interface AdminContextValue {
  isAuthed: boolean;
  login: (email: string, password: string) => Promise<AdminLoginError | null>;
  logout: () => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [isAuthed, setIsAuthed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
      try {
        await callAdminApi({ action: 'me' });
        if (!cancelled) setIsAuthed(true);
      } catch {
        try {
          await supabase.auth.signOut();
        } catch {
          // ignore sign-out failures during restore
        }
      }
    }

    void restoreSession();

    const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setIsAuthed(false);
    });

    return () => {
      cancelled = true;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<AdminLoginError | null> => {
      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) return 'invalid';

      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (error || !data.session) return 'invalid';

      try {
        await callAdminApi({ action: 'me' });
        setIsAuthed(true);
        return null;
      } catch (err) {
        try {
          await supabase.auth.signOut();
        } catch {
          // ignore sign-out failures after rejected admin check
        }
        if (err instanceof AdminApiError) {
          if (err.status === 403) return 'not_admin';
          if (err.status === 401) return 'invalid';
        }
        return 'network';
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    setIsAuthed(false);
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore sign-out failures
    }
  }, []);

  return (
    <AdminContext.Provider value={{ isAuthed, login, logout }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
