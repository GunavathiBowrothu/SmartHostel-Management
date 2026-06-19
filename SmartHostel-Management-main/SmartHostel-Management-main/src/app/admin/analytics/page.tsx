"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  BarChart3, 
  Bed, 
  CreditCard, 
  AlertCircle, 
  CheckCircle,
  Clock, 
  TrendingUp, 
  PieChart, 
  Activity,
  Users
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
}

export default function AdminAnalyticsPage() {
  const [adminUser, setAdminUser] = useState<any | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setAdminUser(JSON.parse(storedUser));
    }
  }, []);

  // Fetch analytics query
  const fetchAnalytics = async (): Promise<AnalyticsData> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/admin/analytics', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch analytics');
    return res.json();
  };

  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ['adminAnalyticsFull'],
    queryFn: fetchAnalytics,
    enabled: !!adminUser
  });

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

  const data = analytics || {
    stats: {
      total_students: 0, total_rooms: 0, total_beds: 0, occupied_beds: 0, vacant_beds: 0,
      pending_beds: 0, maintenance_beds: 0, total_complaints: 0, pending_complaints: 0,
      resolved_complaints: 0, total_fees_collected: 0, total_fees_pending: 0, occupancy_percentage: 0
    },
    complaint_breakdown: [],
    monthly_fee_trends: []
  };

  // Derived metrics
  const totalFinancialDues = Number(data.stats.total_fees_collected) + Number(data.stats.total_fees_pending);
  const feeClearanceRatio = totalFinancialDues > 0 
    ? Math.round((Number(data.stats.total_fees_collected) / totalFinancialDues) * 100) 
    : 0;

  const resolvedComplaintsRatio = data.stats.total_complaints > 0
    ? Math.round((data.stats.resolved_complaints / data.stats.total_complaints) * 100)
    : 0;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-extrabold text-foreground">
          Analytics & Reports
        </h1>
        <p className="text-text-muted font-medium mt-1">
          Review overall hostel performance metrics, room fill ratios, and fee collections.
        </p>
      </div>

      {/* Analytics widgets matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Widget 1: Room Utilization fill indicators */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-6">
          <h3 className="font-display font-extrabold text-lg text-foreground flex items-center gap-2">
            <Bed size={20} className="text-primary" /> Bed Inventory Utilization
          </h3>
          
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-background border border-card-border p-3.5 rounded-xl">
              <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Occupied</span>
              <span className="text-lg font-extrabold text-primary block mt-1">{data.stats.occupied_beds} Beds</span>
            </div>
            <div className="bg-background border border-card-border p-3.5 rounded-xl">
              <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Vacant</span>
              <span className="text-lg font-extrabold text-success block mt-1">{data.stats.vacant_beds} Beds</span>
            </div>
            <div className="bg-background border border-card-border p-3.5 rounded-xl">
              <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Maintenance</span>
              <span className="text-lg font-extrabold text-slate-500 block mt-1">{data.stats.maintenance_beds} Beds</span>
            </div>
          </div>

          <div className="space-y-4 pt-2">
            {/* Occupancy Fill bar */}
            <div className="space-y-1.5 text-xs font-semibold">
              <div className="flex justify-between">
                <span className="text-text-muted">Total Bed Spaces Occupied</span>
                <span className="text-foreground">{data.stats.occupancy_percentage}% Fill</span>
              </div>
              <div className="w-full bg-border rounded-full h-3 overflow-hidden">
                <div 
                  className="bg-primary h-full rounded-full transition-all duration-500" 
                  style={{ width: `${data.stats.occupancy_percentage}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Widget 2: Fee Collections clearance ratio */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-6 flex flex-col justify-between">
          <h3 className="font-display font-extrabold text-lg text-foreground flex items-center gap-2">
            <CreditCard size={20} className="text-primary" /> Fee Clearance Analytics
          </h3>

          <div className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <span className="text-text-muted font-medium block">Total Fees Cleared</span>
              <span className="text-2xl font-display font-extrabold text-success mt-0.5 block">₹{data.stats.total_fees_collected}</span>
            </div>
            <div>
              <span className="text-text-muted font-medium block">Outstanding Dues</span>
              <span className="text-2xl font-display font-extrabold text-warning mt-0.5 block">₹{data.stats.total_fees_pending}</span>
            </div>
          </div>

          <div className="space-y-1.5 text-xs font-semibold mt-4">
            <div className="flex justify-between">
              <span className="text-text-muted">Term Fee Clearance Ratio</span>
              <span className="text-success">{feeClearanceRatio}% Cleared</span>
            </div>
            <div className="w-full bg-border rounded-full h-3 overflow-hidden">
              <div 
                className="bg-success h-full rounded-full transition-all duration-500" 
                style={{ width: `${feeClearanceRatio}%` }}
              />
            </div>
          </div>
        </div>

        {/* Widget 3: Complaint statistics metrics */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-6">
          <h3 className="font-display font-extrabold text-lg text-foreground flex items-center gap-2">
            <AlertCircle size={20} className="text-primary" /> Service Complaint Metrics
          </h3>

          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-background border border-card-border p-3.5 rounded-xl">
              <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Total Raised</span>
              <span className="text-lg font-extrabold text-foreground block mt-1">{data.stats.total_complaints} Tickets</span>
            </div>
            <div className="bg-background border border-card-border p-3.5 rounded-xl">
              <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Pending</span>
              <span className="text-lg font-extrabold text-danger block mt-1">{data.stats.pending_complaints} Tickets</span>
            </div>
            <div className="bg-background border border-card-border p-3.5 rounded-xl">
              <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Resolved</span>
              <span className="text-lg font-extrabold text-success block mt-1">{data.stats.resolved_complaints} Tickets</span>
            </div>
          </div>

          <div className="space-y-1.5 text-xs font-semibold pt-2">
            <div className="flex justify-between">
              <span className="text-text-muted">Resolution Clearance Rate</span>
              <span className="text-foreground">{resolvedComplaintsRatio}% Resolved</span>
            </div>
            <div className="w-full bg-border rounded-full h-3 overflow-hidden">
              <div 
                className="bg-primary h-full rounded-full transition-all duration-500" 
                style={{ width: `${resolvedComplaintsRatio}%` }}
              />
            </div>
          </div>
        </div>

        {/* Widget 4: Complaint categories breakdown */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-6">
          <h3 className="font-display font-extrabold text-lg text-foreground flex items-center gap-2">
            <PieChart size={20} className="text-primary" /> Ticket Category Distributions
          </h3>

          <div className="space-y-3.5 max-h-[160px] overflow-y-auto pr-1">
            {data.complaint_breakdown && data.complaint_breakdown.length > 0 ? (
              data.complaint_breakdown.map((item) => {
                const total = data.stats.total_complaints || 1;
                const percent = Math.round((item.count / total) * 100);
                return (
                  <div key={item.category} className="space-y-1 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span className="capitalize text-foreground">{item.category}</span>
                      <span className="text-text-muted">{item.count} Tickets ({percent}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-indigo-500 h-full rounded-full" 
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-text-muted italic py-6 text-center">No categories breakdowns recorded.</p>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
