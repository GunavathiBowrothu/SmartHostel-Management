"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  AlertCircle, 
  ChevronDown, 
  ChevronUp, 
  Wrench, 
  Clock, 
  CheckCircle, 
  Search, 
  FileText,
  User,
  Activity,
  UserCheck,
  ClipboardList
} from "lucide-react";

interface Complaint {
  id: number;
  student_id: number;
  title: string;
  description: string;
  category: 'room' | 'mess' | 'wifi' | 'electrical' | 'plumbing' | 'other';
  image_url: string | null;
  status: 'open' | 'assigned' | 'in_progress' | 'resolved' | 'closed';
  assigned_staff: string | null;
  created_at: string;
  updated_at: string;
  student_name: string;
  student_email: string;
  room_number: string | null;
  bed_code: string | null;
}

interface ComplaintUpdate {
  id: number;
  complaint_id: number;
  status: string;
  notes: string;
  created_at: string;
  updater_name: string;
  updater_role: string;
}

type TabStatus = 'all' | Complaint['status'] | 'active';

export default function AdminComplaintsPage() {
  const queryClient = useQueryClient();
  const [adminUser, setAdminUser] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<TabStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Expanded panel timeline
  const [expandedComplaintId, setExpandedComplaintId] = useState<number | null>(null);
  const [complaintUpdates, setComplaintUpdates] = useState<ComplaintUpdate[]>([]);
  const [isUpdatesLoading, setIsUpdatesLoading] = useState(false);

  // Status adjustment form
  const [staffName, setStaffName] = useState('');
  const [actionStatus, setActionStatus] = useState('open');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setAdminUser(JSON.parse(storedUser));
    }
  }, []);

  // Fetch complaints
  const fetchAllComplaints = async (): Promise<Complaint[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/complaints', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch complaints');
    return res.json();
  };

  const { data: complaints = [], isLoading } = useQuery<Complaint[]>({
    queryKey: ['adminComplaints'],
    queryFn: fetchAllComplaints,
    enabled: !!adminUser
  });

  // Fetch timeline notes
  const fetchUpdates = async (complaintId: number) => {
    setIsUpdatesLoading(true);
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/complaints/${complaintId}/updates`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setComplaintUpdates(data);
      }
    } catch (err) {
      console.error('Error loading ticket logs:', err);
    } finally {
      setIsUpdatesLoading(false);
    }
  };

  const toggleExpand = (c: Complaint) => {
    if (expandedComplaintId === c.id) {
      setExpandedComplaintId(null);
      setComplaintUpdates([]);
    } else {
      setExpandedComplaintId(c.id);
      setStaffName(c.assigned_staff || '');
      setActionStatus(c.status);
      setResolutionNotes('');
      setActionError('');
      setActionSuccess('');
      fetchUpdates(c.id);
    }
  };

  // Submit status update
  const handleUpdateStatus = async (e: React.FormEvent, complaintId: number) => {
    e.preventDefault();
    setActionLoading(true);
    setActionError('');
    setActionSuccess('');

    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/complaints/${complaintId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: actionStatus,
          assignedStaff: staffName.trim() || null,
          notes: resolutionNotes.trim() || `Status updated to ${actionStatus}`
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Update failed');

      setActionSuccess('Service ticket updated successfully!');
      
      // Update local timeline listings
      fetchUpdates(complaintId);
      
      // Invalidate global lists
      queryClient.invalidateQueries({ queryKey: ['adminComplaints'] });
    } catch (err: any) {
      setActionError(err.message || 'Server error updating ticket.');
    } finally {
      setActionLoading(false);
    }
  };

  // Filter complaints list
  const getFilteredComplaints = () => {
    let list = complaints;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(c => 
        c.title.toLowerCase().includes(q) || 
        c.student_name.toLowerCase().includes(q) || 
        (c.room_number && c.room_number.includes(q))
      );
    }

    if (activeTab === 'active') {
      list = list.filter(c => ['open', 'assigned', 'in_progress'].includes(c.status));
    } else if (activeTab !== 'all') {
      list = list.filter(c => c.status === activeTab);
    }

    return list;
  };

  const filteredComplaints = getFilteredComplaints();

  // Styles maps
  const getStatusBadge = (status: Complaint['status']) => {
    switch (status) {
      case 'closed':
        return 'bg-slate-100 text-slate-500 border-slate-200';
      case 'resolved':
        return 'bg-success-light text-success border-emerald-300';
      case 'in_progress':
        return 'bg-indigo-100 text-primary border-indigo-200';
      case 'assigned':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      default: // open
        return 'bg-danger-light text-danger border-red-200 animate-pulse-subtle';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />
        <div className="h-12 bg-border/40 rounded-xl mb-6" />
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-border/40 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-extrabold text-foreground">
          Complaints & Maintenance
        </h1>
        <p className="text-text-muted font-medium mt-1">
          Review filed service complaints, assign engineering staff, and check resolution updates.
        </p>
      </div>

      {/* Query Filters */}
      <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search title, student or room..."
            className="w-full pl-10 pr-4 py-2 border border-border rounded-xl bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          />
        </div>

        {/* Status Tabs */}
        <div className="flex flex-wrap gap-2 overflow-x-auto w-full md:w-auto">
          {(['all', 'active', 'open', 'assigned', 'in_progress', 'resolved', 'closed'] as TabStatus[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg border font-semibold text-xs capitalize transition-all cursor-pointer ${
                activeTab === tab
                  ? 'bg-primary text-white border-primary shadow-sm shadow-primary/20'
                  : 'bg-background text-text-muted border-border hover:text-foreground hover:bg-slate-50'
              }`}
            >
              {tab === 'all' ? 'All Tickets' : tab === 'completed' ? 'Approved' : tab.replace('_', ' ')} ({
                tab === 'all' 
                  ? complaints.length
                  : tab === 'active'
                    ? complaints.filter(c => ['open', 'assigned', 'in_progress'].includes(c.status)).length
                    : complaints.filter(c => c.status === tab).length
              })
            </button>
          ))}
        </div>
      </div>

      {/* Complaints Accordion Registry */}
      <div className="space-y-4">
        {filteredComplaints.length > 0 ? (
          filteredComplaints.map((c) => {
            const isExpanded = expandedComplaintId === c.id;
            const statusClass = getStatusBadge(c.status);
            
            return (
              <div 
                key={c.id} 
                className={`bg-card border rounded-2xl shadow-sm overflow-hidden transition-all duration-200 ${
                  isExpanded ? 'border-primary shadow-md' : 'border-card-border hover:bg-primary-light/5'
                }`}
              >
                {/* Accordion header */}
                <div 
                  onClick={() => toggleExpand(c)}
                  className="p-5 flex justify-between items-center cursor-pointer select-none"
                >
                  <div className="flex-1 min-w-0 pr-4">
                    <div className="flex flex-wrap gap-2.5 items-center mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary-light px-2 py-0.5 rounded">
                        {c.category}
                      </span>
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded border uppercase tracking-wider ${statusClass}`}>
                        {c.status.replace('_', ' ')}
                      </span>
                      {c.room_number ? (
                        <span className="text-[10px] font-bold text-text-muted bg-slate-100 px-2 py-0.5 rounded">
                          Room {c.room_number} ({c.bed_code})
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-text-muted bg-slate-100 px-2 py-0.5 rounded">
                          Unassigned Space
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-foreground truncate text-base">{c.title}</h3>
                    <p className="text-xs text-text-muted mt-0.5 font-medium">Filed by: {c.student_name}</p>
                  </div>

                  <div className="flex items-center space-x-4">
                    <span className="text-xs text-text-muted hidden sm:inline-block">
                      {new Date(c.created_at).toLocaleDateString()}
                    </span>
                    {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </div>
                </div>

                {/* Expanded control panel */}
                {isExpanded && (
                  <div className="border-t border-border p-6 bg-background/30 space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                      
                      {/* Description & Details */}
                      <div className="lg:col-span-3 space-y-4 text-sm">
                        <div className="bg-card border border-card-border p-4 rounded-xl space-y-2">
                          <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Description detail</span>
                          <p className="text-foreground leading-relaxed font-medium">{c.description}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-xs">
                          <div>
                            <span className="font-bold text-text-muted uppercase tracking-wider block">Reporter Name</span>
                            <span className="font-semibold text-foreground block mt-0.5">{c.student_name}</span>
                          </div>
                          <div>
                            <span className="font-bold text-text-muted uppercase tracking-wider block">Reporter Email</span>
                            <span className="font-semibold text-foreground block mt-0.5 truncate">{c.student_email}</span>
                          </div>
                        </div>

                        {c.image_url && (
                          <div className="space-y-1">
                            <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Attachment Screenshot</span>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img 
                              src={c.image_url} 
                              alt="Attachment proof" 
                              className="max-h-48 rounded-xl object-contain border border-border shadow-sm"
                            />
                          </div>
                        )}
                      </div>

                      {/* Staff Assignment & Status Form */}
                      <div className="lg:col-span-2 bg-card border border-card-border p-5 rounded-xl space-y-4">
                        <h4 className="font-display font-bold text-base text-foreground flex items-center gap-1.5">
                          <UserCheck size={18} className="text-primary" /> Manage Ticket
                        </h4>

                        <form onSubmit={(e) => handleUpdateStatus(e, c.id)} className="space-y-4">
                          <div>
                            <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                              Assigned Service Crew
                            </label>
                            <input
                              type="text"
                              value={staffName}
                              onChange={(e) => setStaffName(e.target.value)}
                              placeholder="e.g. Electrician Kumar"
                              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs"
                              disabled={actionLoading}
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                              Catering Ticket Status
                            </label>
                            <select
                              value={actionStatus}
                              onChange={(e) => setActionStatus(e.target.value)}
                              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs"
                              disabled={actionLoading}
                            >
                              <option value="open">Open</option>
                              <option value="assigned">Assigned</option>
                              <option value="in_progress">In Progress</option>
                              <option value="resolved">Resolved</option>
                              <option value="closed">Closed</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                              Warden Resolution Notes
                            </label>
                            <textarea
                              value={resolutionNotes}
                              onChange={(e) => setResolutionNotes(e.target.value)}
                              placeholder="Describe the update (e.g. Parts ordered, technician dispatched)..."
                              rows={3}
                              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs leading-normal"
                              disabled={actionLoading}
                            />
                          </div>

                          {actionError && (
                            <div className="p-2.5 text-xs text-danger bg-danger-light border border-red-200 rounded-lg">
                              ⚠️ {actionError}
                            </div>
                          )}

                          {actionSuccess && (
                            <div className="p-2.5 text-xs text-success bg-success-light border border-emerald-200 rounded-lg">
                              ✅ {actionSuccess}
                            </div>
                          )}

                          <button
                            type="submit"
                            disabled={actionLoading}
                            className="w-full py-2 bg-primary hover:bg-primary-hover text-white font-bold rounded-lg text-xs hover-lift transition-all cursor-pointer disabled:opacity-50"
                          >
                            {actionLoading ? 'Updating ticket...' : 'Save Ticket Updates'}
                          </button>
                        </form>
                      </div>
                    </div>

                    {/* Timeline Log Updates */}
                    <div className="space-y-3.5 border-t border-border pt-6">
                      <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                        <ClipboardList size={14} className="text-text-muted" /> Resolution Progress Logs
                      </h4>

                      {isUpdatesLoading ? (
                        <p className="text-xs text-text-muted italic py-2">Loading updates...</p>
                      ) : complaintUpdates.length > 0 ? (
                        <div className="space-y-2.5">
                          {complaintUpdates.map((update) => (
                            <div key={update.id} className="p-3 bg-card border border-card-border rounded-xl text-xs flex justify-between items-start hover:bg-slate-50 transition-colors">
                              <div>
                                <span className="font-bold text-foreground block capitalize">{update.status.replace('_', ' ')}</span>
                                <p className="text-text-muted mt-1 leading-relaxed">{update.notes}</p>
                              </div>
                              <div className="text-right text-[10px] text-text-muted ml-4 shrink-0">
                                <span className="font-semibold block">{update.updater_name} ({update.updater_role})</span>
                                <span className="block mt-0.5">{new Date(update.created_at).toLocaleString()}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-text-muted italic py-2 text-center border border-dashed rounded-xl p-4 bg-card">No logs recorded.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="bg-card border border-card-border p-12 text-center rounded-2xl shadow-sm">
            <p className="text-text-muted font-medium text-base">
              No service ticket records match this criteria.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
