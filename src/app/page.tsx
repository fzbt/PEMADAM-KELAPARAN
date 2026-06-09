'use client';

import { useEffect, useState } from 'react';
import { useAppStore } from '@/lib/store';
import { authApi } from '@/lib/api';
import LoginForm from '@/components/pos/LoginForm';
import Navbar from '@/components/pos/Navbar';
import AdminDashboard from '@/components/pos/AdminDashboard';
import KasirDashboard from '@/components/pos/KasirDashboard';
import ProductManagement from '@/components/pos/ProductManagement';
import PosTerminal from '@/components/pos/PosTerminal';
import StockReport from '@/components/pos/StockReport';
import SalesReport from '@/components/pos/SalesReport';
import { Loader2 } from 'lucide-react';

export default function Home() {
  const { token, currentPage, setAuth, setCurrentPage, logout } = useAppStore();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const savedToken = localStorage.getItem('pos_token');
      if (savedToken) {
        try {
          const result = await authApi.me();
          if (result.user) {
            setAuth(savedToken, result.user);
            // Set initial page based on role
            if (result.user.role === 'admin') {
              setCurrentPage('admin-dashboard');
            } else {
              setCurrentPage('kasir-dashboard');
            }
          } else {
            localStorage.removeItem('pos_token');
            logout();
          }
        } catch {
          localStorage.removeItem('pos_token');
          logout();
        }
      }
      setChecking(false);
    };
    checkAuth();
  }, [setAuth, setCurrentPage, logout]);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-amber-500 shadow-lg animate-pulse">
            <span className="text-2xl">🔥</span>
          </div>
          <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm font-medium">Memuat...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!token) {
    return <LoginForm />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'admin-dashboard':
        return <AdminDashboard />;
      case 'kasir-dashboard':
        return <KasirDashboard />;
      case 'products':
        return <ProductManagement />;
      case 'pos':
        return <PosTerminal />;
      case 'stock-report':
        return <StockReport />;
      case 'sales-report':
        return <SalesReport />;
      default:
        return <AdminDashboard />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        {renderPage()}
      </main>
    </div>
  );
}
