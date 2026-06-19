"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { User } from '../types';

const Navbar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Navbar state hydration failed:', e);
      }
    }
  }, [pathname]); // Refresh user state on route changes

  const handleLogout = (e: React.MouseEvent) => {
    e.preventDefault();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    router.push('/login');
  };

  const isActive = (path: string) => pathname === path;

  return (
    <nav className="sticky top-0 z-50 bg-card border-b border-card-border shadow-sm bg-glass backdrop-blur-md">
      <div className="container mx-auto px-6 py-4 flex justify-between items-center">
        <Link 
          href={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/'} 
          className="text-2xl font-display font-extrabold tracking-tight text-gradient flex items-center space-x-2"
        >
          <span>SmartHostel</span>
        </Link>

        <div className="flex items-center space-x-6">
          {user ? (
            <>
              {user.role === 'student' && (
                <>
                  <Link 
                    href="/dashboard" 
                    className={`font-medium transition-colors hover:text-primary py-1 border-b-2 ${
                      isActive('/dashboard') ? 'border-primary text-primary' : 'border-transparent text-text-muted'
                    }`}
                  >
                    Dashboard
                  </Link>
                  <Link 
                    href="/pay" 
                    className={`font-medium transition-colors hover:text-primary py-1 border-b-2 ${
                      isActive('/pay') ? 'border-primary text-primary' : 'border-transparent text-text-muted'
                    }`}
                  >
                    Pay Fee
                  </Link>
                </>
              )}
              {user.role === 'admin' && (
                <Link 
                  href="/admin" 
                  className={`font-medium transition-colors hover:text-primary py-1 border-b-2 ${
                    isActive('/admin') ? 'border-primary text-primary' : 'border-transparent text-text-muted'
                  }`}
                >
                  Admin Panel
                </Link>
              )}

              <span className="hidden md:inline-block text-sm bg-primary-light text-primary px-3 py-1 rounded-full font-semibold">
                👤 {user.name} ({user.role})
              </span>

              <button 
                onClick={handleLogout} 
                className="font-medium text-danger hover:text-red-600 transition-colors py-1 cursor-pointer"
              >
                Logout
              </button>
            </>
          ) : (
            pathname !== '/login' && (
              <Link 
                href="/login" 
                className="px-5 py-2 text-white bg-primary rounded-lg font-semibold hover:bg-primary-hover hover-lift shadow-sm transition-all"
              >
                Sign In
              </Link>
            )
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;