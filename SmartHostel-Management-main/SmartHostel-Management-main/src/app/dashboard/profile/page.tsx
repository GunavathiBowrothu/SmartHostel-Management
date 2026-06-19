"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { 
  User, 
  Bed, 
  CreditCard, 
  AlertTriangle, 
  Calendar, 
  Phone, 
  Mail, 
  ShieldAlert, 
  Clock,
  ChevronRight,
  TrendingUp,
  Activity
} from "lucide-react";
import { Payment } from "../../types";

interface RoomBed {
  id: number;
  room_number: string;
  room_type: string;
  monthly_fee: number;
  bed_code: string;
  student: any;
}

interface Complaint {
  id: number;
  title: string;
  category: string;
  status: string;
  created_at: string;
}

export default function StudentProfilePage() {
  const [user, setUser] = useState<any | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  // React Query Fetchers
  const fetchProfile = async () => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/auth/profile', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch profile');
    return res.json();
  };

  const fetchRooms = async (): Promise<any[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/rooms', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch rooms');
    return res.json();
  };

  const fetchPayments = async (): Promise<Payment[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/payments/my', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch payments');
    return res.json();
  };

  const fetchComplaints = async (): Promise<Complaint[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/complaints/my', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch complaints');
    return res.json();
  };

  // Queries
  const { data: profileData, isLoading: isProfileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: fetchProfile,
    enabled: !!user
  });

  const { data: rooms, isLoading: isRoomsLoading } = useQuery<any[]>({
    queryKey: ['rooms'],
    queryFn: fetchRooms,
    enabled: !!user
  });

  const { data: payments, isLoading: isPaymentsLoading } = useQuery<Payment[]>({
    queryKey: ['myPayments'],
    queryFn: fetchPayments,
    enabled: !!user
  });

  const { data: complaints, isLoading: isComplaintsLoading } = useQuery<Complaint[]>({
    queryKey: ['myComplaints'],
    queryFn: fetchComplaints,
    enabled: !!user
  });

  // Match room bed info
  const myBedInfo = rooms
    ? rooms
        .flatMap(r => r.beds.map((b: any) => ({ ...b, room_number: r.room_number, room_type: r.room_type, monthly_fee: r.monthly_fee })))
        .find(b => b.student?.id === user?.id)
    : null;

  const isGlobalLoading = isProfileLoading || isRoomsLoading || isPaymentsLoading || isComplaintsLoading;

  if (isGlobalLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-48 bg-border/40 rounded-2xl md:col-span-2" />
          <div className="h-48 bg-border/40 rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-48 bg-border/40 rounded-2xl" />
          <div className="h-48 bg-border/40 rounded-2xl" />
        </div>
      </div>
    );
  }

  const profile = profileData || {};

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-extrabold text-foreground">
            Student Profile
          </h1>
          <p className="text-text-muted font-medium mt-1">
            Manage your personal documentation, emergency contacts, and check room history logs.
          </p>
        </div>

        <Link 
          href="/dashboard/settings" 
          className="px-5 py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-primary-hover hover-lift shadow-sm text-sm transition-all"
        >
          Edit Profile Settings
        </Link>
      </div>

      {/* Profile Overview Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Col 1: Personal Info Card */}
        <div className="lg:col-span-2 bg-card border border-card-border p-6 rounded-2xl shadow-sm flex flex-col justify-between hover-lift">
          <div className="space-y-6">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-full bg-primary-light text-primary flex items-center justify-center font-extrabold text-2xl shadow-sm">
                {profile.name ? profile.name.charAt(0).toUpperCase() : '👤'}
              </div>
              <div>
                <h3 className="text-2xl font-display font-bold text-foreground">{profile.name}</h3>
                <span className="inline-block px-2.5 py-0.5 mt-1 text-[10px] font-bold uppercase tracking-wider bg-primary-light text-primary rounded-full">
                  Verified Hostel Resident
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 text-sm">
              <div className="flex items-center space-x-3 text-text-muted">
                <Mail size={16} className="text-primary shrink-0" />
                <div className="min-w-0">
                  <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Email Address</span>
                  <span className="font-semibold text-foreground truncate block">{profile.email}</span>
                </div>
              </div>

              <div className="flex items-center space-x-3 text-text-muted">
                <Phone size={16} className="text-primary shrink-0" />
                <div>
                  <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Contact Number</span>
                  <span className="font-semibold text-foreground block">{profile.phone || 'Not provided'}</span>
                </div>
              </div>

              <div className="flex items-center space-x-3 text-text-muted">
                <Calendar size={16} className="text-primary shrink-0" />
                <div>
                  <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Registered On</span>
                  <span className="font-semibold text-foreground block">
                    {profile.created_at ? new Date(profile.created_at).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-3 text-text-muted">
                <ShieldAlert size={16} className="text-primary shrink-0" />
                <div>
                  <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Emergency Contact</span>
                  <span className="font-semibold text-foreground block">{profile.emergency_contact || 'Not provided'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Col 2: Attendance Card */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm flex flex-col justify-between hover-lift">
          <div>
            <h3 className="font-display font-extrabold text-lg flex items-center gap-2 mb-4">
              <Activity size={20} className="text-primary" /> Attendance Summary
            </h3>
            
            <div className="flex items-center justify-center py-4 relative">
              {/* Circular Present percentage ring */}
              <div className="w-28 h-28 rounded-full border-8 border-primary-light border-t-primary flex flex-col items-center justify-center relative shadow-sm">
                <span className="text-2xl font-extrabold text-foreground leading-none">96.8%</span>
                <span className="text-[9px] font-bold text-text-muted uppercase tracking-wider mt-1">Present</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-center text-xs mt-4">
            <div className="bg-background p-2.5 rounded-xl border border-card-border">
              <span className="font-bold text-text-muted uppercase tracking-wider block">Present</span>
              <span className="text-base font-extrabold text-success mt-0.5 block">152 Days</span>
            </div>
            <div className="bg-background p-2.5 rounded-xl border border-card-border">
              <span className="font-bold text-text-muted uppercase tracking-wider block">Absent</span>
              <span className="text-base font-extrabold text-danger mt-0.5 block">5 Days</span>
            </div>
          </div>
        </div>

      </div>

      {/* Row 2: Room Allocation & History Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left: Room & Bed */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift">
          <h3 className="font-display font-extrabold text-lg flex items-center gap-2 mb-4">
            🛏️ Assigned Bed Space
          </h3>

          {myBedInfo ? (
            <div className="space-y-4 text-sm">
              <div className="p-4 bg-primary-light/10 border border-primary/10 rounded-xl grid grid-cols-2 gap-4">
                <div>
                  <span className="text-xs text-text-muted font-medium block">Room Number</span>
                  <span className="text-base font-bold text-foreground mt-0.5 block">Room {myBedInfo.room_number}</span>
                </div>
                <div>
                  <span className="text-xs text-text-muted font-medium block">Bed Code</span>
                  <span className="text-base font-bold text-foreground mt-0.5 block">Bed Space {myBedInfo.bed_code}</span>
                </div>
                <div>
                  <span className="text-xs text-text-muted font-medium block">Room Type</span>
                  <span className="text-base font-bold text-foreground mt-0.5 block capitalize">{myBedInfo.room_type.replace('-', ' ')}</span>
                </div>
                <div>
                  <span className="text-xs text-text-muted font-medium block">Term Rent</span>
                  <span className="text-base font-bold text-foreground mt-0.5 block">₹{myBedInfo.monthly_fee} / month</span>
                </div>
              </div>

              <div className="flex justify-between items-center text-xs text-text-muted">
                <span>Bed status: occupied</span>
                <Link href="/dashboard/room-allocation" className="text-primary hover:underline font-bold flex items-center gap-0.5">
                  View Room Map <ChevronRight size={14} />
                </Link>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-text-muted text-sm flex flex-col items-center justify-center">
              <p className="mb-4">No active bed space allocations found in databases.</p>
              <Link href="/dashboard/fees" className="px-4 py-2 text-xs font-bold text-white bg-primary rounded-lg hover:bg-primary-hover shadow-sm">
                Register Receipt
              </Link>
            </div>
          )}
        </div>

        {/* Right: Payment Logs Overview */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift flex flex-col justify-between">
          <div>
            <h3 className="font-display font-extrabold text-lg flex items-center gap-2 mb-4">
              💳 Recent Payments
            </h3>
            
            <div className="space-y-3.5">
              {payments && payments.length > 0 ? (
                payments.slice(0, 2).map((p) => (
                  <div key={p.id} className="p-3 bg-background border border-card-border rounded-xl text-xs flex justify-between items-center">
                    <div>
                      <span className="font-bold text-foreground block">₹{p.amount} • {p.room_type.replace('-', ' ')}</span>
                      <span className="text-text-muted block mt-0.5 font-medium">{new Date(p.created_at).toLocaleDateString()}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      p.status === 'completed' 
                        ? 'bg-success-light text-success' 
                        : p.status === 'rejected' 
                          ? 'bg-danger-light text-danger' 
                          : 'bg-warning-light text-warning'
                    }`}>
                      {p.status}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-text-muted text-xs py-4 text-center">No transactions recorded.</p>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-border mt-4 text-right">
            <Link href="/dashboard/fees" className="text-xs font-bold text-primary hover:underline flex items-center justify-end gap-0.5">
              View Fee Portal <ChevronRight size={14} />
            </Link>
          </div>
        </div>

      </div>

      {/* Row 3: Active Complaints Feed */}
      <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift">
        <h3 className="font-display font-extrabold text-lg flex items-center gap-2 mb-4">
          🛠️ Recent Complaints Log
        </h3>

        <div className="space-y-3">
          {complaints && complaints.length > 0 ? (
            complaints.slice(0, 3).map((c) => (
              <div key={c.id} className="p-3 bg-background border border-card-border rounded-xl text-xs flex justify-between items-center">
                <div className="min-w-0 pr-4">
                  <span className="font-bold text-foreground block truncate">{c.title}</span>
                  <span className="text-text-muted font-medium block mt-0.5 capitalize">{c.category} • Filed {new Date(c.created_at).toLocaleDateString()}</span>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                  c.status === 'resolved' || c.status === 'closed'
                    ? 'bg-success-light text-success' 
                    : c.status === 'open' 
                      ? 'bg-danger-light text-danger' 
                      : 'bg-warning-light text-warning'
                }`}>
                  {c.status.replace('_', ' ')}
                </span>
              </div>
            ))
          ) : (
            <p className="text-text-muted text-xs py-4 text-center">No service complaints filed.</p>
          )}
        </div>
      </div>
    </div>
  );
}
