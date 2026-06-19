"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { User } from '../types';
import { 
  LayoutDashboard, 
  Bed, 
  CreditCard, 
  AlertCircle, 
  Utensils, 
  Megaphone, 
  User as UserIcon, 
  Settings, 
  Users, 
  ShieldCheck, 
  BarChart3, 
  LogOut,
  Menu,
  X,
  Bell
} from 'lucide-react';

interface SidebarProps {
  user: User | null;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  unreadNotifications: number;
}

const Sidebar: React.FC<SidebarProps> = ({ user, isOpen, setIsOpen, unreadNotifications }) => {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = (e: React.MouseEvent) => {
    e.preventDefault();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  const isActive = (path: string) => {
    if (path === '/dashboard' || path === '/admin') {
      return pathname === path;
    }
    return pathname.startsWith(path);
  };

  // Student Modules
  const studentLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Room Allocation', path: '/dashboard/room-allocation', icon: Bed },
    { name: 'Fee Management', path: '/dashboard/fees', icon: CreditCard },
    { name: 'Complaints', path: '/dashboard/complaints', icon: AlertCircle },
    { name: 'Mess Management', path: '/dashboard/mess', icon: Utensils },
    { name: 'Notice Board', path: '/dashboard/notices', icon: Megaphone },
    { name: 'Student Profile', path: '/dashboard/profile', icon: UserIcon },
    { name: 'Settings', path: '/dashboard/settings', icon: Settings },
  ];

  // Admin Modules
  const adminLinks = [
    { name: 'Dashboard', path: '/admin', icon: LayoutDashboard },
    { name: 'Room Management', path: '/admin/rooms', icon: Bed },
    { name: 'Student Management', path: '/admin/students', icon: Users },
    { name: 'Fee Management', path: '/admin/fees', icon: CreditCard },
    { name: 'Complaints & MT', path: '/admin/complaints', icon: AlertCircle },
    { name: 'Mess Management', path: '/admin/mess', icon: Utensils },
    { name: 'Notice Board', path: '/admin/notices', icon: Megaphone },
    { name: 'Warden Management', path: '/admin/wardens', icon: ShieldCheck },
    { name: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
    { name: 'Settings', path: '/dashboard/settings', icon: Settings }, // Settings shared for password change etc
  ];

  const links = user?.role === 'admin' ? adminLinks : studentLinks;

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Layout */}
      <aside 
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-72 bg-card border-r border-card-border shadow-premium transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header/Logo */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-card-border bg-glass">
          <Link 
            href={user?.role === 'admin' ? '/admin' : '/dashboard'}
            onClick={() => setIsOpen(false)}
            className="text-2xl font-display font-extrabold tracking-tight text-gradient flex items-center space-x-2"
          >
            <span>SmartHostel</span>
          </Link>
          <button 
            onClick={() => setIsOpen(false)}
            className="lg:hidden p-1.5 rounded-lg border border-border text-text-muted hover:text-foreground hover:bg-primary-light transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-4 py-6 overflow-y-auto space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                href={link.path}
                onClick={() => setIsOpen(false)}
                className={`flex items-center justify-between px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${
                  active 
                    ? 'bg-primary text-white shadow-md shadow-primary/20 scale-[1.02]' 
                    : 'text-text-muted hover:text-foreground hover:bg-primary-light/50 hover:translate-x-1'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon size={18} className={active ? 'text-white' : 'text-text-muted'} />
                  <span>{link.name}</span>
                </div>
                {link.path === '/dashboard/notices' && unreadNotifications > 0 && (
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    active ? 'bg-white text-primary' : 'bg-primary text-white'
                  }`}>
                    {unreadNotifications}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Profile Footer */}
        {user && (
          <div className="p-4 border-t border-card-border bg-glass backdrop-blur-md">
            <div className="flex items-center space-x-3 mb-4 px-2">
              <div className="w-10 h-10 rounded-full bg-primary-light text-primary flex items-center justify-center font-bold text-base shadow-sm">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate text-foreground leading-tight">{user.name}</p>
                <p className="text-xs text-text-muted truncate capitalize leading-tight">{user.role}</p>
              </div>
            </div>

            <button 
              onClick={handleLogout}
              className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl border border-danger/20 text-danger bg-danger-light/10 hover:bg-danger-light hover:text-danger font-semibold text-sm transition-all duration-200 cursor-pointer hover-lift"
            >
              <LogOut size={16} />
              <span>Log Out</span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
};

export default Sidebar;
