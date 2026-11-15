// resources/js/Layouts/AdminLayout.jsx

import { useEffect, useState } from 'react';
import { Sidebar } from '../Components/Admin/Sidebar';
import { Header } from '../Components/Admin/Header';

export function AdminLayout({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    const stored = localStorage.getItem('admin-dark');
    if (stored !== null) return stored === '1';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Apply dark mode
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('admin-dark', darkMode ? '1' : '0');
  }, [darkMode]);

  // Save collapsed state
  useEffect(() => {
    localStorage.setItem('admin-collapsed', sidebarCollapsed ? '1' : '0');
  }, [sidebarCollapsed]);

  // Restore collapsed state
  useEffect(() => {
    const stored = localStorage.getItem('admin-collapsed');
    if (stored === '1') setSidebarCollapsed(true);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
      <div className="flex">
        {/* ⭐ Sidebar FIXED — sticky top-0 h-screen */}
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        {/* ⭐ Main area — scroll natural */}
        <div className="flex-1 min-w-0 min-h-screen">
          {/* ⭐ Navbar — sticky top-0 (ikut scroll, tapi tetap di atas) */}
          <Header
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)}
            darkMode={darkMode}
            onToggleDark={() => setDarkMode(!darkMode)}
          />

          {/* ⭐ Konten — max-width di tengah untuk layar besar */}
          <main className="p-4 sm:p-5 lg:p-6">
            <div className="mx-auto w-full 3xl:max-w-[1300px]">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}