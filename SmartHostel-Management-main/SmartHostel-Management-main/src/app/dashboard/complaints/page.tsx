"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  AlertCircle, 
  Plus, 
  Clock, 
  User, 
  CheckCircle2, 
  ChevronDown, 
  ChevronUp, 
  Upload, 
  FileText,
  Wrench,
  CheckCircle,
  HelpCircle
} from "lucide-react";

interface Complaint {
  id: number;
  title: string;
  description: string;
  category: 'room' | 'mess' | 'wifi' | 'electrical' | 'plumbing' | 'other';
  image_url: string | null;
  status: 'open' | 'assigned' | 'in_progress' | 'resolved' | 'closed';
  assigned_staff: string | null;
  created_at: string;
  updated_at: string;
  room_number?: string;
  bed_code?: string;
}

interface ComplaintUpdate {
  id: number;
  complaint_id: number;
  updated_by: number;
  status: string;
  notes: string;
  created_at: string;
  updater_name: string;
  updater_role: string;
}

export default function StudentComplaintsPage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('room');
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [expandedComplaintId, setExpandedComplaintId] = useState<number | null>(null);
  const [complaintUpdates, setComplaintUpdates] = useState<ComplaintUpdate[]>([]);
  const [isUpdatesLoading, setIsUpdatesLoading] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // React Query Fetcher
  const fetchMyComplaints = async (): Promise<Complaint[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/complaints/my', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch complaints');
    return res.json();
  };

  const { data: complaints, isLoading } = useQuery<Complaint[]>({
    queryKey: ['myComplaints'],
    queryFn: fetchMyComplaints
  });

  // Fetch complaint timeline history updates when expanded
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
      console.error('Error fetching updates:', err);
    } finally {
      setIsUpdatesLoading(false);
    }
  };

  const toggleExpand = (complaintId: number) => {
    if (expandedComplaintId === complaintId) {
      setExpandedComplaintId(null);
      setComplaintUpdates([]);
    } else {
      setExpandedComplaintId(complaintId);
      fetchUpdates(complaintId);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files ? e.target.files[0] : null;

    if (!file) {
      setImage(null);
      setImagePreview('');
      return;
    }

    if (!file.type.match('image.*')) {
      setError('Please upload images only (PNG, JPG, or JPEG).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image file must be below 10MB.');
      return;
    }

    setImage(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!title.trim() || !description.trim()) {
      setError('Please enter both title and complaint description.');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) return;

    setLoading(true);

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('category', category);
    if (image) {
      formData.append('image', image);
    }

    try {
      const res = await fetch('http://localhost:5000/api/complaints', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit complaint');
      }

      setSuccess('Complaint ticket raised successfully!');
      setTitle('');
      setDescription('');
      setCategory('room');
      setImage(null);
      setImagePreview('');
      setIsFormOpen(false);

      // Reload complaints list cache
      queryClient.invalidateQueries({ queryKey: ['myComplaints'] });
    } catch (err: any) {
      setError(err.message || 'Server connection issue. Try again.');
    } finally {
      setLoading(false);
    }
  };

  // Status helper mapping
  const getStatusDetails = (status: Complaint['status']) => {
    switch (status) {
      case 'closed':
        return { text: 'Closed', color: 'bg-slate-100 text-slate-500 border-slate-200' };
      case 'resolved':
        return { text: 'Resolved', color: 'bg-success-light text-success border-emerald-300' };
      case 'in_progress':
        return { text: 'In Progress', color: 'bg-indigo-100 text-primary border-indigo-200' };
      case 'assigned':
        return { text: 'Assigned', color: 'bg-blue-100 text-blue-700 border-blue-200' };
      default: // open
        return { text: 'Open / Pending', color: 'bg-danger-light text-danger border-red-200 animate-pulse-subtle' };
    }
  };

  const getStepIndex = (status: Complaint['status']) => {
    switch (status) {
      case 'closed': return 4;
      case 'resolved': return 3;
      case 'in_progress': return 2;
      case 'assigned': return 1;
      default: return 0; // open
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />
        <div className="h-20 bg-border/40 rounded-xl" />
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-24 bg-border/40 rounded-2xl" />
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
            Complaints & Maintenance
          </h1>
          <p className="text-text-muted font-medium mt-1">
            File utility complaints (water, electricity, Wi-Fi) and track response progress.
          </p>
        </div>

        <button
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="px-5 py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-primary-hover hover-lift shadow-sm text-sm transition-all flex items-center gap-2 cursor-pointer"
        >
          <Plus size={16} />
          {isFormOpen ? 'Close Ticket Form' : 'Raise Service Complaint'}
        </button>
      </div>

      {/* File Complaint Form */}
      {isFormOpen && (
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-premium animate-fade-in">
          <h3 className="text-xl font-display font-bold text-foreground mb-4">Create Service Ticket</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                  Complaint Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
                  disabled={loading}
                >
                  <option value="room">Room / Furniture</option>
                  <option value="mess">Mess & Food Quality</option>
                  <option value="wifi">Wi-Fi & Internet</option>
                  <option value="electrical">Electrical / Fan / Light</option>
                  <option value="plumbing">Plumbing / Water / Washroom</option>
                  <option value="other">Other Issues</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                  Ticket Summary (Title)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => { setTitle(e.target.value); setError(''); }}
                  placeholder="e.g. Fan Regulator broken"
                  className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Detailed Issue Description
              </label>
              <textarea
                value={description}
                onChange={(e) => { setDescription(e.target.value); setError(''); }}
                placeholder="Please explain the details of the problem (e.g. location, specific signs) so our maintenance crew can carry correct tools."
                rows={4}
                className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm leading-relaxed"
                required
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5 font-medium">
                Upload Photo Proof (Optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="w-full text-xs text-text-muted file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary-light file:text-primary hover:file:bg-opacity-80 cursor-pointer"
                disabled={loading}
              />
            </div>

            {imagePreview && (
              <div className="p-2 border border-border rounded-xl bg-background flex justify-center items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src={imagePreview} 
                  alt="Complaint Preview" 
                  className="max-h-48 rounded-lg object-contain shadow-sm"
                />
              </div>
            )}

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

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl hover-lift text-sm transition-all flex justify-center items-center cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Submitting ticket...' : 'Publish Service Ticket'}
            </button>
          </form>
        </div>
      )}

      {/* Complaints List Accordion */}
      <div className="space-y-4">
        {complaints && complaints.length > 0 ? (
          complaints.map((c) => {
            const statusStyle = getStatusDetails(c.status);
            const isExpanded = expandedComplaintId === c.id;
            const currentStep = getStepIndex(c.status);
            
            return (
              <div 
                key={c.id} 
                className={`bg-card border rounded-2xl shadow-sm overflow-hidden transition-all duration-200 ${
                  isExpanded ? 'border-primary shadow-md' : 'border-card-border hover:bg-primary-light/5'
                }`}
              >
                {/* Header Accordion Summary */}
                <div 
                  onClick={() => toggleExpand(c.id)}
                  className="p-5 flex justify-between items-center cursor-pointer select-none"
                >
                  <div className="flex-1 min-w-0 pr-4">
                    <div className="flex flex-wrap gap-2.5 items-center mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary-light px-2 py-0.5 rounded">
                        {c.category}
                      </span>
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded border uppercase tracking-wider ${statusStyle.color}`}>
                        {statusStyle.text}
                      </span>
                      {c.room_number && (
                        <span className="text-[10px] font-bold text-text-muted bg-slate-100 px-2 py-0.5 rounded">
                          Room {c.room_number}
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-foreground truncate text-base">{c.title}</h3>
                  </div>

                  <div className="flex items-center space-x-4">
                    <span className="text-xs text-text-muted hidden sm:inline-block">
                      {new Date(c.created_at).toLocaleDateString()}
                    </span>
                    {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-border p-6 bg-background/30 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                      
                      {/* Left: Detail descriptions */}
                      <div className="md:col-span-3 space-y-4 text-sm">
                        <div>
                          <span className="text-xs font-bold text-text-muted uppercase tracking-wider block">Description</span>
                          <p className="text-foreground leading-relaxed mt-1">{c.description}</p>
                        </div>

                        {c.assigned_staff && (
                          <div className="flex items-center space-x-2 text-text-muted bg-primary-light/10 p-3 rounded-xl border border-primary-light">
                            <Wrench size={16} className="text-primary" />
                            <span className="font-medium text-xs">
                              Assigned Staff: <span className="font-bold text-foreground">{c.assigned_staff}</span>
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Right: Uploaded proof image */}
                      <div className="md:col-span-2 flex flex-col justify-start">
                        {c.image_url ? (
                          <div>
                            <span className="text-xs font-bold text-text-muted uppercase tracking-wider block mb-1.5">Attachment Proof</span>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img 
                              src={c.image_url} 
                              alt="Attachment" 
                              className="max-h-40 rounded-xl object-cover border border-border shadow-sm"
                            />
                          </div>
                        ) : (
                          <div className="p-4 border border-dashed border-border rounded-xl flex items-center justify-center text-text-muted text-xs h-32">
                            No photo attachment
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Progress Step Indicator */}
                    <div className="bg-card border border-card-border p-5 rounded-xl space-y-4">
                      <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider">Complaint Progress Timeline</h4>
                      
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center relative gap-4 px-2">
                        {/* Horizontal connector bar for larger screens */}
                        <div className="absolute left-10 right-10 top-1/2 -translate-y-1/2 h-0.5 bg-border z-0 hidden sm:block" />

                        {['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed'].map((step, idx) => {
                          const isActiveStep = currentStep >= idx;
                          return (
                            <div key={step} className="z-10 flex sm:flex-col items-center sm:text-center space-x-3 sm:space-x-0">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 border-white shadow-md ${
                                isActiveStep ? 'bg-primary text-white' : 'bg-slate-200 text-slate-400'
                              }`}>
                                {idx + 1}
                              </div>
                              <span className={`text-xs font-semibold mt-1.5 ${
                                isActiveStep ? 'text-foreground font-bold' : 'text-text-muted'
                              }`}>
                                {step}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Update History timelines notes */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                        <FileText size={14} /> Update Logs & Resolution Notes
                      </h4>

                      {isUpdatesLoading ? (
                        <div className="py-4 text-center text-xs text-text-muted">Loading logs...</div>
                      ) : complaintUpdates.length > 0 ? (
                        <div className="space-y-2.5">
                          {complaintUpdates.map((update) => (
                            <div key={update.id} className="p-3 bg-card border border-card-border rounded-xl text-xs flex justify-between items-start">
                              <div>
                                <span className="font-bold text-foreground block capitalize">{update.status.replace('_', ' ')}</span>
                                <p className="text-text-muted mt-1 leading-relaxed">{update.notes}</p>
                              </div>
                              <div className="text-right text-[10px] text-text-muted ml-4">
                                <span className="font-semibold block">{update.updater_name} ({update.updater_role})</span>
                                <span className="block mt-0.5">{new Date(update.created_at).toLocaleString()}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-3 bg-card border border-dashed border-border rounded-xl text-xs text-center text-text-muted">
                          No history logs recorded.
                        </div>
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
              No active maintenance tickets raised.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
