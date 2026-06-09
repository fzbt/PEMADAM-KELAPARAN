'use client';

import { useState } from 'react';
import { Flame, Sun, Moon, Menu, LogOut, User as UserIcon, LayoutDashboard, Package, FileText, ShoppingCart } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { useAppStore } from '@/lib/store';

interface NavLink {
  page: string;
  label: string;
  icon: React.ReactNode;
}

export default function Navbar() {
  const { user, currentPage, setCurrentPage, logout } = useAppStore();
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const adminLinks: NavLink[] = [
    { page: 'admin-dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { page: 'products', label: 'Kelola Barang', icon: <Package className="h-4 w-4" /> },
    { page: 'stock-report', label: 'Laporan Stok', icon: <FileText className="h-4 w-4" /> },
    { page: 'sales-report', label: 'Laporan Penjualan', icon: <FileText className="h-4 w-4" /> },
  ];

  const kasirLinks: NavLink[] = [
    { page: 'kasir-dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { page: 'pos', label: 'Transaksi Baru', icon: <ShoppingCart className="h-4 w-4" /> },
  ];

  const links = user?.role === 'admin' ? adminLinks : kasirLinks;

  const handleNavClick = (page: string) => {
    setCurrentPage(page);
    setMobileOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('pos_token');
    logout();
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-orange-200 dark:border-orange-900/50 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md">
      <div className="flex h-14 items-center px-4 md:px-6">
        {/* Logo */}
        <div className="flex items-center gap-2 mr-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-400 to-amber-500 shadow-sm">
            <Flame className="h-4 w-4 text-white" />
          </div>
          <span className="hidden sm:inline font-bold text-sm bg-gradient-to-r from-orange-600 to-amber-600 dark:from-orange-400 dark:to-amber-400 bg-clip-text text-transparent">
            Pemadam Kelaparan
          </span>
        </div>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-1">
          {links.map((link) => (
            <Button
              key={link.page}
              variant={currentPage === link.page ? 'default' : 'ghost'}
              size="sm"
              className={
                currentPage === link.page
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:from-orange-600 hover:to-amber-600 shadow-sm'
                  : 'text-muted-foreground hover:text-orange-600 dark:hover:text-orange-400'
              }
              onClick={() => handleNavClick(link.page)}
            >
              {link.icon}
              <span className="ml-1.5">{link.label}</span>
            </Button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {/* Dark mode toggle */}
          <div className="flex items-center gap-1.5">
            <Sun className="h-4 w-4 text-amber-500" />
            <Switch
              checked={theme === 'dark'}
              onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
              className="data-[state=checked]:bg-orange-500"
            />
            <Moon className="h-4 w-4 text-orange-500" />
          </div>

          <Separator orientation="vertical" className="h-6 mx-1" />

          {/* User dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-2 px-2">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="bg-gradient-to-br from-orange-400 to-amber-500 text-white text-xs">
                    {user?.username?.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden sm:inline text-sm font-medium">{user?.username}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem disabled>
                <UserIcon className="mr-2 h-4 w-4" />
                <span>{user?.username} ({user?.role})</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-red-600 dark:text-red-400">
                <LogOut className="mr-2 h-4 w-4" />
                Keluar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Mobile menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64">
              <SheetTitle className="flex items-center gap-2 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-400 to-amber-500 shadow-sm">
                  <Flame className="h-4 w-4 text-white" />
                </div>
                <span className="font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                  Pemadam Kelaparan
                </span>
              </SheetTitle>
              <Separator className="mb-4" />
              <nav className="flex flex-col gap-1">
                {links.map((link) => (
                  <Button
                    key={link.page}
                    variant={currentPage === link.page ? 'default' : 'ghost'}
                    className={
                      currentPage === link.page
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:from-orange-600 hover:to-amber-600 justify-start shadow-sm'
                        : 'justify-start text-muted-foreground hover:text-orange-600 dark:hover:text-orange-400'
                    }
                    onClick={() => handleNavClick(link.page)}
                  >
                    {link.icon}
                    <span className="ml-2">{link.label}</span>
                  </Button>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
