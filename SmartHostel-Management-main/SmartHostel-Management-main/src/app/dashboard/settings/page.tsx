"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { User, Settings, Save, Lock, ShieldCheck, HelpCircle } from "lucide-react";

export default function StudentSettingsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fetch current user details query
  const fetchProfile = async () => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/auth/profile', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to load profile');
    return res.json();
  };

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: fetchProfile
  });

  // Pre-fill fields once profile data loads
  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setPhone(profile.phone || '');
      setEmergencyContact(profile.emergency_contact || '');
    }
  }, [profile]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim()) {
      setError('Name field is required.');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) return;

    setSubmitting(true);

    const body: any = {
      name: name.trim(),
      phone: phone.trim() || null,
      emergencyContact: emergencyContact.trim() || null
    };

    // Include password change if user typed a new password
    if (newPassword) {
      if (!currentPassword) {
        setError('Please enter your current password to authorize a password update.');
        setSubmitting(false);
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('New passwords do not match.');
        setSubmitting(false);
        return;
      }
      if (newPassword.length < 6) {
        setError('New password must be at least 6 characters long.');
        setSubmitting(false);
        return;
      }
      body.currentPassword = currentPassword;
      body.newPassword = newPassword;
    }

    try {
      const res = await fetch('http://localhost:5000/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update profile settings.');
      }

      setSuccess('Profile configuration saved successfully.');
      
      // Update local storage user details if changed
      if (data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
        // Refresh Navbar / Sidebar hydrations
        window.dispatchEvent(new Event('storage'));
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    } catch (err: any) {
      setError(err.message || 'Server error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />
        <div className="h-64 bg-border/40 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-extrabold text-foreground">
          Profile Settings
        </h1>
        <p className="text-text-muted font-medium mt-1">
          Update your credentials, configure emergency contacts, and change your account passwords.
        </p>
      </div>

      <div className="bg-card border border-card-border p-8 rounded-2xl shadow-sm">
        <form onSubmit={handleUpdateProfile} className="space-y-6">
          <h3 className="font-display font-bold text-lg text-foreground border-b border-border pb-2 flex items-center gap-2">
            <Settings size={18} className="text-primary" /> Personal Information
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
                required
                disabled={submitting}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Email Address (Unchangeable)
              </label>
              <input
                type="email"
                value={profile?.email || ''}
                className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-text-muted focus:outline-none text-sm cursor-not-allowed opacity-75"
                disabled
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Mobile Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm font-semibold"
                disabled={submitting}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Emergency Guardian Contact
              </label>
              <input
                type="text"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="e.g. Father: +91 98765 43211"
                className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm font-semibold"
                disabled={submitting}
              />
            </div>
          </div>

          <h3 className="font-display font-bold text-lg text-foreground border-b border-border pb-2 pt-4 flex items-center gap-2">
            <Lock size={18} className="text-primary" /> Security & Password
          </h3>
          <p className="text-xs text-text-muted font-medium -mt-2">Leave blank if you do not wish to modify your account password.</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
                disabled={submitting}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
                disabled={submitting}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm passwords"
                className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
                disabled={submitting}
              />
            </div>
          </div>

          {error && (
            <div className="p-3 text-xs text-danger bg-danger-light rounded-lg border border-red-200">
              ⚠️ {error}
            </div>
          )}

          {success && (
            <div className="p-3 text-xs text-success bg-success-light rounded-lg border border-emerald-200">
              ✅ {success}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl hover-lift text-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save size={16} />
              {submitting ? 'Saving settings...' : 'Save Configuration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
