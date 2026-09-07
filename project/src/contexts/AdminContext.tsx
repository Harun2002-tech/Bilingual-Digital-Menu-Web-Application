import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

const ADMIN_PIN = '1234';

interface AdminContextValue {
  isAuthed: boolean;
  login: (pin: string) => boolean;
  logout: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [isAuthed, setIsAuthed] = useState(false);

  const login = useCallback((pin: string) => {
    if (pin === ADMIN_PIN) {
      setIsAuthed(true);
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => setIsAuthed(false), []);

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
