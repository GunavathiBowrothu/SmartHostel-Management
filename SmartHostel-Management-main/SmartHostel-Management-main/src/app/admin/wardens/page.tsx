"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  ShieldCheck, 
  Plus, 
  Trash2, 
  Mail, 
  Calendar, 
  UserPlus, 
  Lock,
  User,
  CheckCircle,
  HelpCircle
} from "lucide-react";

interface Warden {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export default function AdminWardensPage() {
  const queryClient = useQueryClient();
  const [adminUser, setAdminUser] = useState<any | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setAdminUser(JSON.parse(storedUser));
    }
  }, []);

  // Fetch wardens query
  const fetchWardens = async (): Promise<Warden[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/admin/wardens', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch wardens list');
    return res.json();
  };

  const { data: wardens = [], isLoading } = useQuery<Warden[]>({
    queryKey: ['adminWardens'],
    queryFn: fetchWardens,
    enabled: !!adminUser
  });

  const handleCreateWarden = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!name.trim() || !email.trim() || !password) {
      setFormError('Please enter all fields.');
      return;
    }

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    const token = localStorage.getItem('token');

    try {
      const res = await fetch('http://localhost:5000/api/admin/wardens', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Warden creation failed');

      setFormSuccess('Warden administrator account created successfully!');
      setName('');
      setEmail('');
      setPassword('');

      queryClient.invalidateQueries({ queryKey: ['adminWardens'] });
    } catch (err: any) {
      setFormError(err.message || 'Server error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteWarden = async (id: number) => {
    if (adminUser && adminUser.id === id) {
      alert('Action denied: Cannot delete your own active administrative session.');
      return;
    }

    if (!confirm('Are you sure you want to delete this warden account? This action is permanent.')) return;
    const token = localStorage.getItem('token');

    try {
      const res = await fetch(`http://localhost:5000/api/admin/wardens/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Delete failed');

      queryClient.invalidateQueries({ queryKey: ['adminWardens'] });
    } catch (err: any) {
      alert(err.message || 'Server error deleting warden account.');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="h-64 bg-border/40 rounded-2xl animate-pulse" />
          <div className="h-64 bg-border/40 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-extrabold text-foreground">
          Warden Management
        </h1>
        <p className="text-text-muted font-medium mt-1">
          Create and manage hostel warden accounts. Grant secure administrative console accesses.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        
        {/* Left: Create Warden Form */}
        <div className="lg:col-span-2 bg-card border border-card-border p-6 rounded-2xl shadow-sm h-fit">
          <h3 className="font-display font-bold text-lg text-foreground border-b border-border pb-3 flex items-center gap-2 mb-4">
            <UserPlus size={18} className="text-primary" /> Create Warden Account
          </h3>

          <form onSubmit={handleCreateWarden} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); setFormError(''); setFormSuccess(''); }}
                placeholder="e.g. Warden Rajesh"
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs"
                required
                disabled={submitting}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setFormError(''); setFormSuccess(''); }}
                placeholder="e.g. rajesh@smarthostel.com"
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs font-mono"
                required
                disabled={submitting}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setFormError(''); setFormSuccess(''); }}
                placeholder="Min 6 characters"
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs"
                required
                disabled={submitting}
              />
            </div>

            {formError && (
              <div className="p-3 text-xs text-danger bg-danger-light rounded-lg border border-red-200">
                ⚠️ {formError}
              </div>
            )}

            {formSuccess && (
              <div className="p-3 text-xs text-success bg-success-light rounded-lg border border-emerald-200">
                ✅ {formSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-lg text-xs hover-lift transition-all cursor-pointer flex justify-center items-center gap-1.5"
            >
              <ShieldCheck size={14} />
              {submitting ? 'Creating Account...' : 'Generate Access Permissions'}
            </button>
          </form>
        </div>

        {/* Right: Wardens List */}
        <div className="lg:col-span-3 space-y-4">
          <h3 className="font-display font-bold text-lg text-foreground border-b border-border pb-3 flex items-center gap-2">
            Active Wardens ({wardens.length})
          </h3>

          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
            {wardens.map((warden) => (
              <div 
                key={warden.id} 
                className="bg-card border border-card-border p-5 rounded-xl text-xs flex justify-between items-center hover-lift"
              >
                <div className="flex items-center space-x-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-primary-light text-primary flex items-center justify-center font-bold text-sm shrink-0">
                    {warden.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-foreground text-sm truncate">{warden.name}</h4>
                    <span className="text-text-muted block mt-0.5 font-mono truncate">{warden.email}</span>
                    <span className="text-[10px] text-text-muted block mt-1.5 flex items-center gap-0.5">
                      <Calendar size={10} /> Active since {new Date(warden.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {adminUser && adminUser.id !== warden.id && (
                  <button
                    onClick={() => handleDeleteWarden(warden.id)}
                    className="p-2.5 rounded-xl border border-danger/20 text-danger bg-danger-light/10 hover:bg-danger hover:text-white transition-colors cursor-pointer shrink-0"
                    title="Delete Warden Access"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
