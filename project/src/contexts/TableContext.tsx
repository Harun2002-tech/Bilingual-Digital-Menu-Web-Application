import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

const STORAGE_KEY = 'ours_cafe_table';
const BASE_URL_KEY = 'ours_cafe_base_url';

interface TableContextValue {
  tableNumber: string | null;
  baseUrl: string;
}

const TableContext = createContext<TableContextValue | null>(null);

export function TableProvider({ children }: { children: ReactNode }) {
  const [tableNumber, setTableNumber] = useState<string | null>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored || null;
  });

  const [baseUrl] = useState(() => {
    const stored = localStorage.getItem(BASE_URL_KEY);
    if (stored) return stored;
    const current = window.location.origin;
    localStorage.setItem(BASE_URL_KEY, current);
    return current;
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const table = params.get('table');
    if (table) {
      setTableNumber(table);
      localStorage.setItem(STORAGE_KEY, table);
    }
  }, []);

  useEffect(() => {
    if (tableNumber) {
      localStorage.setItem(STORAGE_KEY, tableNumber);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [tableNumber]);

  return (
    <TableContext.Provider value={{ tableNumber, baseUrl }}>
      {children}
    </TableContext.Provider>
  );
}

export function useTable() {
  const ctx = useContext(TableContext);
  if (!ctx) throw new Error('useTable must be used within TableProvider');
  return ctx;
}
