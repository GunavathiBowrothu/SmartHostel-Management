"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import PaymentCard from "../../components/PaymentCard";
import { Payment } from "../../types";
import { 
  CreditCard, 
  Search, 
  Download, 
  RefreshCw,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  FileSpreadsheet
} from "lucide-react";

type TabStatus = 'all' | 'pending' | 'completed' | 'rejected';

export default function AdminFeesPage() {
  const queryClient = useQueryClient();
  const [adminUser, setAdminUser] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<TabStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setAdminUser(JSON.parse(storedUser));
    }
  }, []);

  const fetchPayments = async (): Promise<Payment[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/payments', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch payments');
    return res.json();
  };

  const { data: payments = [], isLoading, error } = useQuery<Payment[]>({
    queryKey: ['adminPayments'],
    queryFn: fetchPayments,
    enabled: !!adminUser
  });

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['adminPayments'] });
  };

  // Filter payments by search query and active tab status
  const getFilteredPayments = () => {
    let list = payments;
    
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(p => 
        (p.student_name && p.student_name.toLowerCase().includes(q)) || 
        p.upi_ref_id.toLowerCase().includes(q)
      );
    }

    if (activeTab !== 'all') {
      list = list.filter(p => p.status === activeTab);
    }

    return list;
  };

  const filteredPayments = getFilteredPayments();

  // Export report to CSV
  const exportToCSV = () => {
    if (!payments || payments.length === 0) return;
    const headers = ['ID', 'Student Name', 'Room Preference', 'Amount Paid', 'UPI Ref ID', 'Status', 'Submitted Date'];
    const rows = payments.map(p => [
      p.id,
      p.student_name || 'N/A',
      p.room_type,
      p.amount,
      p.upi_ref_id,
      p.status,
      new Date(p.created_at).toLocaleString()
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val.toString().replace(/"/g, '""')}"`).join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `hostel_payments_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />
        <div className="h-12 bg-border/40 rounded-xl mb-6" />
        <div className="space-y-4">
          {[1, 2].map(i => (
            <div key={i} className="h-28 bg-border/40 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-extrabold text-foreground">
            Fee Approvals Portal
          </h1>
          <p className="text-text-muted font-medium mt-1">
            Verify and approve uploaded transaction receipts. Export financial registry lists.
          </p>
        </div>

        <div className="flex gap-3">
          <button 
            onClick={exportToCSV}
            disabled={payments.length === 0}
            className="px-4 py-2 bg-success text-white font-semibold rounded-lg hover:bg-emerald-600 hover-lift text-sm transition-all flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
          >
            <FileSpreadsheet size={16} /> Export CSV
          </button>
          
          <button 
            onClick={handleRefresh}
            className="px-4 py-2 border border-border bg-card text-foreground font-semibold rounded-lg hover-lift text-sm transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-danger-light text-danger border border-red-200 rounded-xl font-medium">
          ⚠️ Failed to load fee records. Please try refreshing.
        </div>
      )}

      {/* Query Filters Grid */}
      <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student or UPI ID..."
            className="w-full pl-10 pr-4 py-2 border border-border rounded-xl bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          />
        </div>

        {/* Status Tabs */}
        <div className="flex flex-wrap gap-2 overflow-x-auto w-full md:w-auto">
          {(['all', 'pending', 'completed', 'rejected'] as TabStatus[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg border font-semibold text-xs capitalize transition-all cursor-pointer ${
                activeTab === tab
                  ? 'bg-primary text-white border-primary shadow-sm shadow-primary/20'
                  : 'bg-background text-text-muted border-border hover:text-foreground hover:bg-slate-50'
              }`}
            >
              {tab === 'completed' ? 'Approved' : tab} ({
                tab === 'all' 
                  ? payments.length 
                  : payments.filter(p => p.status === tab).length
              })
            </button>
          ))}
        </div>
      </div>

      {/* Submissions Cards List */}
      <div className="space-y-5">
        {filteredPayments.length > 0 ? (
          filteredPayments.map((payment) => (
            <PaymentCard 
              key={payment.id}
              paymentId={payment.id}
              studentName={payment.student_name || 'Anonymous Student'}
              roomType={payment.room_type}
              amount={payment.amount}
              upiId={payment.upi_ref_id}
              date={new Date(payment.created_at).toLocaleString()}
              screenshotUrl={payment.screenshot_url}
              initialStatus={payment.status}
              onStatusUpdated={handleRefresh}
            />
          ))
        ) : (
          <div className="bg-card border border-card-border p-12 text-center rounded-2xl shadow-sm">
            <p className="text-text-muted font-medium text-base">
              No payment receipt submissions found.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
