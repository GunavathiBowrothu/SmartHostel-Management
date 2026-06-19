"use client";

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React from 'react';

type AuthFormProps = {
  isRegister?: boolean;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AuthForm = ({ isRegister = false }: AuthFormProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  
  const router = useRouter();

  const handleValidation = (): boolean => {
    setError('');
    
    if (isRegister && !name.trim()) {
      setError('Please enter your full name');
      return false;
    }
    
    if (!EMAIL_REGEX.test(email)) {
      setError('Please enter a valid email address');
      return false;
    }
    
    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return false;
    }
    
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess('');
    
    if (!handleValidation()) return;

    setLoading(true);

    try {
      const endpoint = isRegister ? 'register' : 'login';
      const bodyPayload = isRegister 
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const res = await fetch(`http://localhost:5000/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Authentication failed');
      }

      if (isRegister) {
        setSuccess('Registration successful! Redirecting to login page...');
        setTimeout(() => {
          router.push('/login');
        }, 1500);
      } else {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        
        setSuccess('Login successful! Welcome back.');
        setTimeout(() => {
          if (data.user.role === 'admin') {
            router.push('/admin');
          } else {
            router.push('/dashboard');
          }
        }, 1000);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Server error, please try again later.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 animate-fade-in">
      <div className="w-full max-w-md p-8 space-y-6 bg-card border border-card-border shadow-premium rounded-2xl">
        <h1 className="text-3xl font-display font-extrabold text-center text-gradient">
          {isRegister ? 'Create Account' : 'Welcome Back'}
        </h1>
        <p className="text-center text-text-muted -mt-4 text-sm font-medium">
          {isRegister ? 'Join SmartHostel to manage payments' : 'Sign in to access your student portal'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {isRegister && (
            <div>
              <label className="block text-sm font-semibold text-text-muted mb-1.5" htmlFor="name">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                placeholder="Aarav Sharma"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(''); }}
                className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                disabled={loading}
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-text-muted mb-1.5" htmlFor="email">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              placeholder="aarav@domain.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(''); }}
              className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-text-muted mb-1.5" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              disabled={loading}
            />
          </div>

          {/* Feedback messages */}
          {error && (
            <div className="p-3 text-sm text-danger bg-danger-light rounded-lg font-medium border border-red-200">
              ⚠️ {error}
            </div>
          )}

          {success && (
            <div className="p-3 text-sm text-success bg-success-light rounded-lg font-medium border border-emerald-200">
              ✅ {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 text-lg font-bold text-white bg-primary rounded-lg hover:bg-primary-hover hover-lift shadow-md transition-all flex justify-center items-center cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center space-x-2">
                <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Processing...</span>
              </span>
            ) : (
              isRegister ? 'Register' : 'Login'
            )}
          </button>
        </form>

        <p className="text-center text-text-muted text-sm font-medium">
          {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          <Link 
            href={isRegister ? '/login' : '/register'} 
            className="font-bold text-primary hover:text-primary-hover transition-colors"
          >
            {isRegister ? 'Login' : 'Sign Up'}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default AuthForm;