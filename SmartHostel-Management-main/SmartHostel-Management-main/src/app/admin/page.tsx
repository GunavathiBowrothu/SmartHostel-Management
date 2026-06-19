"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { 
  Users, 
  Bed, 
  CreditCard, 
  AlertCircle, 
  Wrench, 
  TrendingUp, 
  Calendar, 
  ArrowUpRight,
  TrendingDown,
  UserPlus,
  ArrowRight
} from "lucide-react";

interface AnalyticsData {
  stats: {
    total_students: number;
    total_rooms: number;
    total_beds: number;
    occupied_beds: number;
    vacant_beds: number;
    pending_beds: number;
    maintenance_beds: number;
    total_complaints: number;
    pending_complaints: number;
    resolved_complaints: number;
    total_fees_collected: string | number;
    total_fees_pending: string | number;
    occupancy_percentage: number;
  };
  complaint_breakdown: { category: string; count: number }[];
  monthly_fee_trends: { month: string; collected: string | number }[];
  recent_registrations: { id: number; name: string; email: string; created_at: string }[];
}

export default function AdminDashboardPage() {
  const [adminUser, setAdminUser] = useState<any | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setAdminUser(JSON.parse(storedUser));
    }
  }, []);

  const fetchAnalytics = async (): Promise<AnalyticsData> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/admin/analytics', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch analytics');
    return res.json();
  };

  const { data: analytics, isLoading, error } = useQuery<AnalyticsData>({
    queryKey: ['adminAnalytics'],
    queryFn: fetchAnalytics,
    enabled: !!adminUser
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Title */}
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-32 bg-border/40 rounded-2xl" />
          ))}
        </div>
        {/* Layout Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="h-64 bg-border/40 rounded-2xl lg:col-span-2" />
          <div className="h-64 bg-border/40 rounded-2xl" />
        </div>
      </div>
    );
  }

  const data = analytics || {
    stats: {
      total_students: 0, total_rooms: 0, total_beds: 0, occupied_beds: 0, vacant_beds: 0,
      pending_beds: 0, maintenance_beds: 0, total_complaints: 0, pending_complaints: 0,
      resolved_complaints: 0, total_fees_collected: 0, total_fees_pending: 0, occupancy_percentage: 0
    },
    complaint_breakdown: [],
    monthly_fee_trends: [],
    recent_registrations: []
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title Header */}
      <div>
        <h1 className="text-3xl font-display font-extrabold text-foreground">
          Administrative Dashboard
        </h1>
        <p className="text-text-muted font-medium mt-1">
          Welcome back, Warden. Here is a summary of hostel occupancies, ticket backlogs, and clearance updates.
        </p>
      </div>

      {/* Stats Counter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Total Students */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Total Students</span>
            <span className="text-3xl font-display font-extrabold text-foreground block">{data.stats.total_students}</span>
          </div>
          <div className="p-3 bg-primary-light text-primary rounded-xl">
            <Users size={24} />
          </div>
        </div>

        {/* Total Occupancy Rate */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Occupancy Rate</span>
            <span className="text-3xl font-display font-extrabold text-foreground block">{data.stats.occupancy_percentage}%</span>
          </div>
          <div className="p-3 bg-success-light text-success rounded-xl">
            <Bed size={24} />
          </div>
        </div>

        {/* Pending Fee Clearances */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Pending Fees</span>
            <span className="text-3xl font-display font-extrabold text-warning block">₹{data.stats.total_fees_pending}</span>
          </div>
          <div className="p-3 bg-warning-light text-warning rounded-xl">
            <CreditCard size={24} />
          </div>
        </div>

        {/* Pending Complaints */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Pending Tickets</span>
            <span className="text-3xl font-display font-extrabold text-danger block">{data.stats.pending_complaints}</span>
          </div>
          <div className="p-3 bg-danger-light text-danger rounded-xl">
            <AlertCircle size={24} />
          </div>
        </div>

      </div>

      {/* Sub Widgets Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left: Occupancy Gauge & Financials */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Detailed Occupancy Analytics */}
          <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-6">
            <div className="flex justify-between items-center pb-2 border-b border-border">
              <h3 className="font-display font-bold text-lg text-foreground">Occupancy & Bed Inventory</h3>
              <Link href="/admin/rooms" className="text-xs text-primary hover:underline font-bold flex items-center gap-0.5">
                Room Manager <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-background p-4 rounded-xl border border-card-border">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Total Beds</span>
                <span className="text-xl font-extrabold text-foreground mt-1 block">{data.stats.total_beds}</span>
              </div>
              <div className="bg-background p-4 rounded-xl border border-card-border">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Occupied</span>
                <span className="text-xl font-extrabold text-primary mt-1 block">{data.stats.occupied_beds}</span>
              </div>
              <div className="bg-background p-4 rounded-xl border border-card-border">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Vacant</span>
                <span className="text-xl font-extrabold text-success mt-1 block">{data.stats.vacant_beds}</span>
              </div>
              <div className="bg-background p-4 rounded-xl border border-card-border">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Maintenance</span>
                <span className="text-xl font-extrabold text-slate-500 mt-1 block">{data.stats.maintenance_beds}</span>
              </div>
            </div>

            {/* Visual Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-text-muted">Fill Ratio</span>
                <span className="text-foreground">{data.stats.occupancy_percentage}% Filled</span>
              </div>
              <div className="w-full bg-border rounded-full h-3.5 overflow-hidden">
                <div 
                  className="bg-primary h-full rounded-full transition-all duration-500" 
                  style={{ width: `${data.stats.occupancy_percentage}%` }}
                />
              </div>
            </div>
          </div>

          {/* Financial Overview Widget */}
          <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-6">
            <div className="flex justify-between items-center pb-2 border-b border-border">
              <h3 className="font-display font-bold text-lg text-foreground">Fee Collection Overview</h3>
              <Link href="/admin/fees" className="text-xs text-primary hover:underline font-bold flex items-center gap-0.5">
                Verify Fees <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-success-light/20 border border-success/15 p-5 rounded-2xl flex items-start space-x-4">
                <div className="p-2.5 bg-success text-white rounded-xl">
                  <TrendingUp size={20} />
                </div>
                <div>
                  <span className="text-xs text-text-muted font-medium block">Total Fees Collected</span>
                  <span className="text-2xl font-display font-extrabold text-success mt-0.5 block">₹{data.stats.total_fees_collected}</span>
                </div>
              </div>

              <div className="bg-warning-light/20 border border-warning/15 p-5 rounded-2xl flex items-start space-x-4">
                <div className="p-2.5 bg-warning text-white rounded-xl">
                  <TrendingDown size={20} />
                </div>
                <div>
                  <span className="text-xs text-text-muted font-medium block">Pending Fees Receivables</span>
                  <span className="text-2xl font-display font-extrabold text-warning mt-0.5 block">₹{data.stats.total_fees_pending}</span>
                </div>
              </div>
            </div>

            {/* Monthly Trend Indicators */}
            {data.monthly_fee_trends && data.monthly_fee_trends.length > 0 && (
              <div>
                <p className="text-xs font-bold text-text-muted uppercase tracking-wider mb-4">Collection Trends</p>
                <div className="flex items-end justify-between h-28 pt-2 px-4 border-b border-l border-border/80">
                  {data.monthly_fee_trends.map((item, idx) => {
                    const maxVal = Math.max(...data.monthly_fee_trends.map(t => Number(t.collected))) || 1;
                    const percentHeight = Math.max(10, (Number(item.collected) / maxVal) * 100);
                    return (
                      <div key={idx} className="flex flex-col items-center flex-1 group relative">
                        <div 
                          className="bg-primary hover:bg-primary-hover w-8 rounded-t-lg transition-all duration-300 relative"
                          style={{ height: `${percentHeight}px` }}
                        >
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max bg-slate-800 text-white text-[9px] font-bold px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                            ₹{item.collected}
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-text-muted mt-2 block select-none">{item.month}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Right Col: Alerts & Recent registrations */}
        <div className="space-y-8">
          
          {/* Maintenance Alerts */}
          <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm flex flex-col justify-start space-y-4">
            <h3 className="font-display font-bold text-lg text-foreground border-b border-border pb-2 flex items-center gap-2">
              <Wrench size={18} className="text-danger" /> Maintenance Alerts
            </h3>
            
            {data.stats.maintenance_beds > 0 || data.stats.pending_complaints > 0 ? (
              <div className="space-y-3.5">
                {data.stats.maintenance_beds > 0 && (
                  <div className="p-3 bg-slate-100 border border-slate-200 rounded-xl text-xs flex justify-between items-center text-slate-700">
                    <span className="font-semibold">Rooms Bed Spaces Under Repair</span>
                    <span className="font-extrabold">{data.stats.maintenance_beds} Beds Lock</span>
                  </div>
                )}
                {data.stats.pending_complaints > 0 && (
                  <div className="p-3 bg-danger-light border border-red-200 rounded-xl text-xs flex justify-between items-center text-danger">
                    <span className="font-semibold">Unresolved Resident Complaints</span>
                    <span className="font-extrabold">{data.stats.pending_complaints} Tickets</span>
                  </div>
                )}
                <div className="pt-2 text-right">
                  <Link href="/admin/complaints" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-0.5">
                    Service Tickets Panel <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            ) : (
              <p className="text-xs text-text-muted italic py-4 text-center">No systems under maintenance.</p>
            )}
          </div>

          {/* Recent Registrations Feed */}
          <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm flex flex-col justify-start space-y-4">
            <h3 className="font-display font-bold text-lg text-foreground border-b border-border pb-2 flex items-center gap-2">
              <UserPlus size={18} className="text-primary" /> Recent Registrations
            </h3>

            <div className="space-y-3">
              {data.recent_registrations && data.recent_registrations.length > 0 ? (
                data.recent_registrations.map((student) => (
                  <div key={student.id} className="flex items-center justify-between p-2.5 rounded-xl border border-card-border bg-background/50 text-xs">
                    <div className="min-w-0 pr-4">
                      <span className="font-bold text-foreground block truncate">{student.name}</span>
                      <span className="text-text-muted block mt-0.5 truncate">{student.email}</span>
                    </div>
                    <span className="text-[10px] text-text-muted font-medium whitespace-nowrap">
                      {new Date(student.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-text-muted italic py-4 text-center">No student records registered.</p>
              )}
            </div>

            <div className="pt-2 text-right border-t border-border mt-4">
              <Link href="/admin/students" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-0.5">
                All Students Directory <ArrowRight size={14} />
              </Link>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}