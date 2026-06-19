"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { User, Payment } from "../types";
import { 
  Bed, 
  CreditCard, 
  AlertTriangle, 
  Utensils, 
  Bell, 
  ChevronRight, 
  CheckCircle,
  Clock,
  HelpCircle
} from "lucide-react";

interface BedInfo {
  id: number;
  bed_code: string;
  status: string;
  student: User | null;
}

interface Room {
  id: number;
  room_number: string;
  room_type: string;
  monthly_fee: number;
  status: string;
  beds: BedInfo[];
}

interface Complaint {
  id: number;
  title: string;
  description: string;
  category: string;
  status: 'open' | 'assigned' | 'in_progress' | 'resolved' | 'closed';
  created_at: string;
  room_number?: string;
  bed_code?: string;
}

interface MessMenu {
  id: number;
  day_of_week: string;
  breakfast: string;
  lunch: string;
  snacks: string;
  dinner: string;
}

interface Notification {
  id: number;
  title: string;
  message: string;
  is_read: boolean;
  type: string;
  created_at: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        router.push('/login');
      }
    }
  }, [router]);

  // React Query Fetchers
  const fetchMyPayments = async (): Promise<Payment[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/payments/my', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch payments');
    return res.json();
  };

  const fetchRooms = async (): Promise<Room[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/rooms', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch rooms');
    return res.json();
  };

  const fetchMyComplaints = async (): Promise<Complaint[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/complaints/my', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch complaints');
    return res.json();
  };

  const fetchMessMenu = async (): Promise<MessMenu[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/mess/menu', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch mess menu');
    return res.json();
  };

  const fetchNotifications = async (): Promise<Notification[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/notifications', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch notifications');
    return res.json();
  };

  // Queries
  const { data: payments, isLoading: isPaymentsLoading } = useQuery<Payment[]>({
    queryKey: ['myPayments'],
    queryFn: fetchMyPayments,
    enabled: !!user
  });

  const { data: rooms, isLoading: isRoomsLoading } = useQuery<Room[]>({
    queryKey: ['rooms'],
    queryFn: fetchRooms,
    enabled: !!user
  });

  const { data: complaints, isLoading: isComplaintsLoading } = useQuery<Complaint[]>({
    queryKey: ['myComplaints'],
    queryFn: fetchMyComplaints,
    enabled: !!user
  });

  const { data: messMenu, isLoading: isMessLoading } = useQuery<MessMenu[]>({
    queryKey: ['messMenu'],
    queryFn: fetchMessMenu,
    enabled: !!user
  });

  const { data: notifications, isLoading: isNotifLoading } = useQuery<Notification[]>({
    queryKey: ['myNotificationsOverview'],
    queryFn: fetchNotifications,
    enabled: !!user
  });

  // Derived Info
  const myBedInfo = rooms
    ? rooms
        .flatMap(r => r.beds.map(b => ({ ...b, room_number: r.room_number, room_type: r.room_type, monthly_fee: r.monthly_fee })))
        .find(b => b.student?.id === user?.id)
    : null;

  const latestPayment = payments && payments.length > 0 ? payments[0] : null;

  const activeComplaintsCount = complaints 
    ? complaints.filter(c => ['open', 'assigned', 'in_progress'].includes(c.status)).length 
    : 0;
  
  const latestComplaint = complaints && complaints.length > 0 ? complaints[0] : null;

  // Today's Menu lookup
  const getTodayMenu = (): MessMenu | null => {
    if (!messMenu) return null;
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const todayName = days[new Date().getDay()];
    return messMenu.find(m => m.day_of_week === todayName) || null;
  };
  
  const todayMenu = getTodayMenu();

  const isGlobalLoading = isPaymentsLoading || isRoomsLoading || isComplaintsLoading || isMessLoading || isNotifLoading;

  if (isGlobalLoading) {
    return (
      <div className="space-y-8 animate-pulse">
        {/* Header skeleton */}
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-32 bg-border/40 rounded-2xl" />
          <div className="h-32 bg-border/40 rounded-2xl" />
          <div className="h-32 bg-border/40 rounded-2xl" />
        </div>

        {/* Widgets Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="h-64 bg-border/40 rounded-2xl" />
          <div className="h-64 bg-border/40 rounded-2xl" />
          <div className="h-64 bg-border/40 rounded-2xl" />
          <div className="h-64 bg-border/40 rounded-2xl" />
        </div>
      </div>
    );
  }

  // Styles helpers
  const getPaymentBadgeClass = (status: Payment['status']) => {
    switch (status) {
      case 'completed': return 'bg-success-light text-success border border-emerald-300';
      case 'rejected': return 'bg-danger-light text-danger border border-red-300';
      default: return 'bg-warning-light text-warning border border-amber-300';
    }
  };

  const getComplaintBadgeClass = (status: Complaint['status']) => {
    switch (status) {
      case 'resolved':
      case 'closed':
        return 'bg-success-light text-success border border-emerald-300';
      case 'in_progress':
      case 'assigned':
        return 'bg-warning-light text-warning border border-amber-300';
      default:
        return 'bg-danger-light text-danger border border-red-300';
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Header */}
      <div>
        <h1 className="text-4xl font-display font-extrabold text-gradient leading-tight">
          Welcome back, {user?.name}!
        </h1>
        <p className="text-text-muted font-medium mt-1">Here is a quick overview of your hostel residence today.</p>
      </div>

      {/* Quick Statistics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift flex items-center space-x-4">
          <div className="p-3 bg-primary-light text-primary rounded-xl">
            <Bed size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-text-muted uppercase tracking-wider">Room Allocation</p>
            <p className="text-lg font-extrabold mt-0.5 text-foreground">
              {myBedInfo ? `Room ${myBedInfo.room_number} (${myBedInfo.bed_code})` : 'Awaiting Allocation'}
            </p>
          </div>
        </div>

        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift flex items-center space-x-4">
          <div className="p-3 bg-success-light text-success rounded-xl">
            <CreditCard size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-text-muted uppercase tracking-wider">Term Fee Status</p>
            <p className="text-lg font-extrabold mt-0.5 text-foreground capitalize">
              {latestPayment ? latestPayment.status : 'No Submissions'}
            </p>
          </div>
        </div>

        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift flex items-center space-x-4">
          <div className="p-3 bg-danger-light text-danger rounded-xl">
            <AlertTriangle size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-text-muted uppercase tracking-wider">Active Complaints</p>
            <p className="text-lg font-extrabold mt-0.5 text-foreground">
              {activeComplaintsCount} Pending
            </p>
          </div>
        </div>
      </div>

      {/* Main Widgets Dashboard Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Widget 1: Room Details */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm flex flex-col hover-lift">
          <div className="flex justify-between items-center mb-4 pb-3 border-b border-border">
            <h3 className="font-display font-extrabold text-lg flex items-center gap-2">
              🛏️ Current Room Details
            </h3>
            <Link href="/dashboard/room-allocation" className="text-xs font-bold text-primary hover:underline flex items-center gap-0.5">
              Room Matrix <ChevronRight size={14} />
            </Link>
          </div>
          
          {myBedInfo ? (
            <div className="flex-1 flex flex-col justify-between space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-text-muted font-medium">Room Number</p>
                  <p className="text-base font-bold text-foreground mt-0.5">{myBedInfo.room_number}</p>
                </div>
                <div>
                  <p className="text-text-muted font-medium">Bed Assigned</p>
                  <p className="text-base font-bold text-foreground mt-0.5">Bed Space {myBedInfo.bed_code}</p>
                </div>
                <div>
                  <p className="text-text-muted font-medium">Room Type</p>
                  <p className="text-base font-bold text-foreground mt-0.5 capitalize">{myBedInfo.room_type.replace('-', ' ')}</p>
                </div>
                <div>
                  <p className="text-text-muted font-medium">Monthly Rent</p>
                  <p className="text-base font-bold text-foreground mt-0.5">₹{myBedInfo.monthly_fee}</p>
                </div>
              </div>
              <div className="pt-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold bg-success-light text-success rounded-full uppercase tracking-wider">
                  <CheckCircle size={12} /> Occupied / Confirmed
                </span>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-center items-center py-6 text-center">
              <p className="text-text-muted text-sm max-w-xs mb-4">
                You have no active bed allocation. Please submit your fee payment screenshot to get auto-allocated a room space.
              </p>
              <Link href="/dashboard/fees" className="px-5 py-2 text-xs font-bold text-white bg-primary rounded-lg hover:bg-primary-hover hover-lift shadow-sm">
                Complete Fee Verification
              </Link>
            </div>
          )}
        </div>

        {/* Widget 2: Fee Status Widget */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm flex flex-col hover-lift">
          <div className="flex justify-between items-center mb-4 pb-3 border-b border-border">
            <h3 className="font-display font-extrabold text-lg flex items-center gap-2">
              💳 Latest Fee Status
            </h3>
            <Link href="/dashboard/fees" className="text-xs font-bold text-primary hover:underline flex items-center gap-0.5">
              Fee Portal <ChevronRight size={14} />
            </Link>
          </div>

          {latestPayment ? (
            <div className="flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-muted font-medium">Submitted Amount</span>
                  <span className="font-bold text-foreground">₹{latestPayment.amount}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-text-muted font-medium">Verification Status</span>
                  <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full uppercase tracking-wider ${getPaymentBadgeClass(latestPayment.status)}`}>
                    {latestPayment.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted font-medium">Submission Date</span>
                  <span className="font-semibold text-foreground">{new Date(latestPayment.created_at).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted font-medium">UPI ID Reference</span>
                  <span className="font-mono text-xs font-semibold text-text-muted">{latestPayment.upi_ref_id}</span>
                </div>
              </div>

              {latestPayment.status === 'completed' && (
                <div className="pt-2">
                  <Link href={`/receipt/${latestPayment.id}`} className="text-xs text-primary hover:text-primary-hover font-bold hover:underline">
                    📄 Print Invoice Receipt →
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-center items-center py-6 text-center">
              <p className="text-text-muted text-sm max-w-xs mb-4">
                No active term transactions have been recorded. Pay fees now to request a hostel bed space.
              </p>
              <Link href="/dashboard/fees" className="px-5 py-2 text-xs font-bold text-white bg-primary rounded-lg hover:bg-primary-hover hover-lift shadow-sm">
                Pay Term Fees
              </Link>
            </div>
          )}
        </div>

        {/* Widget 3: Today's Mess Menu */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm flex flex-col hover-lift">
          <div className="flex justify-between items-center mb-4 pb-3 border-b border-border">
            <h3 className="font-display font-extrabold text-lg flex items-center gap-2">
              🍽️ Today's Menu ({new Date().toLocaleDateString('en-US', { weekday: 'short' })})
            </h3>
            <Link href="/dashboard/mess" className="text-xs font-bold text-primary hover:underline flex items-center gap-0.5">
              Full Week Menu <ChevronRight size={14} />
            </Link>
          </div>

          {todayMenu ? (
            <div className="flex-1 grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-background border border-card-border rounded-xl">
                <span className="font-bold text-primary block mb-0.5">🌅 Breakfast</span>
                <span className="text-text-muted font-medium leading-tight block">{todayMenu.breakfast}</span>
              </div>
              <div className="p-3 bg-background border border-card-border rounded-xl">
                <span className="font-bold text-primary block mb-0.5">☀️ Lunch</span>
                <span className="text-text-muted font-medium leading-tight block">{todayMenu.lunch}</span>
              </div>
              <div className="p-3 bg-background border border-card-border rounded-xl">
                <span className="font-bold text-primary block mb-0.5">☕ Evening Tea</span>
                <span className="text-text-muted font-medium leading-tight block">{todayMenu.snacks}</span>
              </div>
              <div className="p-3 bg-background border border-card-border rounded-xl">
                <span className="font-bold text-primary block mb-0.5">🌙 Dinner</span>
                <span className="text-text-muted font-medium leading-tight block">{todayMenu.dinner}</span>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center py-6 text-text-muted text-sm">
              Menu details currently unavailable.
            </div>
          )}
        </div>

        {/* Widget 4: Complaint & Maintenance Status */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm flex flex-col hover-lift">
          <div className="flex justify-between items-center mb-4 pb-3 border-b border-border">
            <h3 className="font-display font-extrabold text-lg flex items-center gap-2">
              🛠️ Complaint Status
            </h3>
            <Link href="/dashboard/complaints" className="text-xs font-bold text-primary hover:underline flex items-center gap-0.5">
              File Complaint <ChevronRight size={14} />
            </Link>
          </div>

          {latestComplaint ? (
            <div className="flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2.5 text-sm">
                <div>
                  <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Latest Ticket</span>
                  <span className="font-bold text-foreground block mt-0.5 truncate">{latestComplaint.title}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-text-muted font-medium">Ticket Category</span>
                  <span className="font-semibold text-foreground capitalize">{latestComplaint.category}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-text-muted font-medium">Ticket Status</span>
                  <span className={`px-2 py-0.5 text-xs font-bold rounded-full capitalize ${getComplaintBadgeClass(latestComplaint.status)}`}>
                    {latestComplaint.status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <div className="pt-2 text-xs flex justify-between items-center">
                <span className="text-text-muted font-medium">Submitted on {new Date(latestComplaint.created_at).toLocaleDateString()}</span>
                <Link href="/dashboard/complaints" className="text-primary hover:text-primary-hover font-bold flex items-center gap-0.5">
                  Track Ticket <ChevronRight size={12} />
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-center items-center py-6 text-center">
              <p className="text-text-muted text-sm max-w-xs mb-4">
                No active maintenance complaints recorded. Keep your hostel room spaces working perfectly.
              </p>
              <Link href="/dashboard/complaints" className="px-5 py-2 text-xs font-bold text-white bg-primary rounded-lg hover:bg-primary-hover hover-lift shadow-sm">
                Raise Service Complaint
              </Link>
            </div>
          )}
        </div>

      </div>

      {/* Widget 5: Recent Announcements / Notice Board Feed */}
      <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift">
        <div className="flex justify-between items-center mb-6 pb-3 border-b border-border">
          <h3 className="font-display font-extrabold text-lg flex items-center gap-2">
            📢 Recent Announcements
          </h3>
          <Link href="/dashboard/notices" className="text-xs font-bold text-primary hover:underline flex items-center gap-0.5">
            Announcement Feed <ChevronRight size={14} />
          </Link>
        </div>

        <div className="space-y-4">
          {notifications && notifications.length > 0 ? (
            notifications.slice(0, 3).map((notif) => (
              <div key={notif.id} className="flex items-start space-x-3.5 p-3 rounded-xl border border-card-border bg-background/50 hover:bg-background transition-colors text-sm">
                <div className="p-2 bg-primary-light text-primary rounded-lg mt-0.5">
                  <Bell size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-foreground truncate block">{notif.title}</span>
                    <span className="text-[10px] text-text-muted font-medium whitespace-nowrap ml-2">
                      {new Date(notif.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted mt-1 leading-relaxed">{notif.message}</p>
                </div>
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-text-muted text-sm">
              No recent notifications or announcements available.
            </div>
          )}
        </div>
      </div>

    </div>
  );
}