"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Megaphone, 
  Plus, 
  Trash2, 
  Pin, 
  Save, 
  Calendar, 
  HelpCircle, 
  CheckCircle,
  AlertCircle
} from "lucide-react";

interface Notice {
  id: number;
  title: string;
  content: string;
  category: 'general' | 'hostel' | 'fee' | 'emergency' | 'events';
  is_pinned: boolean;
  attachment_url: string | null;
  creator_name: string;
  created_at: string;
}

export default function AdminNoticeBoardPage() {
  const queryClient = useQueryClient();
  const [adminUser, setAdminUser] = useState<any | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('general');
  const [isPinned, setIsPinned] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState('');

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setAdminUser(JSON.parse(storedUser));
    }
  }, []);

  // Fetch notices query
  const fetchNotices = async (): Promise<Notice[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/notices', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch notices');
    return res.json();
  };

  const { data: notices = [], isLoading } = useQuery<Notice[]>({
    queryKey: ['adminNotices'],
    queryFn: fetchNotices,
    enabled: !!adminUser
  });

  const handlePostNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!title.trim() || !content.trim()) {
      setFormError('Please enter both title and body content.');
      return;
    }

    setSubmitting(true);
    const token = localStorage.getItem('token');

    try {
      const res = await fetch('http://localhost:5000/api/notices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          category,
          isPinned,
          attachmentUrl: attachmentUrl.trim() || null
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Announcement post failed');

      setFormSuccess('Announcement notice published and broadcasted to students!');
      setTitle('');
      setContent('');
      setCategory('general');
      setIsPinned(false);
      setAttachmentUrl('');

      queryClient.invalidateQueries({ queryKey: ['adminNotices'] });
    } catch (err: any) {
      setFormError(err.message || 'Server error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePin = async (id: number) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/notices/${id}/pin`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        queryClient.invalidateQueries({ queryKey: ['adminNotices'] });
      }
    } catch (err) {
      console.error('Error toggling pin state:', err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this notice permanently?')) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/notices/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        queryClient.invalidateQueries({ queryKey: ['adminNotices'] });
      }
    } catch (err) {
      console.error('Error deleting notice:', err);
    }
  };

  const getCategoryBadgeColor = (cat: Notice['category']) => {
    switch (cat) {
      case 'emergency': return 'bg-red-100 text-red-700 border-red-200';
      case 'fee': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'events': return 'bg-indigo-100 text-primary border-indigo-200';
      case 'hostel': return 'bg-purple-100 text-purple-700 border-purple-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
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
          Notice Board Publisher
        </h1>
        <p className="text-text-muted font-medium mt-1">
          Publish official circular bulletins, events schedule announcements, and toggle pinned alerts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        
        {/* Left: Create Notice Form */}
        <div className="lg:col-span-2 bg-card border border-card-border p-6 rounded-2xl shadow-sm h-fit">
          <h3 className="font-display font-bold text-lg text-foreground border-b border-border pb-3 flex items-center gap-2 mb-4">
            <Megaphone size={18} className="text-primary" /> Create Announcement
          </h3>

          <form onSubmit={handlePostNotice} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Notice Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => { setTitle(e.target.value); setFormError(''); setFormSuccess(''); }}
                placeholder="e.g. Wi-Fi Maintenance Schedule"
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs"
                required
                disabled={submitting}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Notice Content
              </label>
              <textarea
                value={content}
                onChange={(e) => { setContent(e.target.value); setFormError(''); setFormSuccess(''); }}
                placeholder="Write announcement body details here..."
                rows={5}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs leading-normal"
                required
                disabled={submitting}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs"
                  disabled={submitting}
                >
                  <option value="general">General</option>
                  <option value="hostel">Hostel</option>
                  <option value="fee">Fee</option>
                  <option value="emergency">Emergency</option>
                  <option value="events">Events</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-3">
                  Pin Board Option
                </label>
                <label className="inline-flex items-center space-x-2 text-xs font-semibold text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="w-4 h-4 text-primary bg-background border-border rounded focus:ring-primary cursor-pointer"
                    disabled={submitting}
                  />
                  <span>Pin to Top</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Attachment URL Link (Optional)
              </label>
              <input
                type="text"
                value={attachmentUrl}
                onChange={(e) => setAttachmentUrl(e.target.value)}
                placeholder="e.g. http://docs.google.com/rulebook.pdf"
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs"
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
              className="w-full py-2.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-lg text-xs hover-lift transition-all cursor-pointer flex justify-center items-center gap-1.5 disabled:opacity-50"
            >
              <Megaphone size={14} />
              {submitting ? 'Publishing...' : 'Publish Announcement'}
            </button>
          </form>
        </div>

        {/* Right: Published Notices Logs */}
        <div className="lg:col-span-3 space-y-4">
          <h3 className="font-display font-bold text-lg text-foreground border-b border-border pb-3 flex items-center gap-2">
            Published Announcements ({notices.length})
          </h3>

          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
            {notices.length > 0 ? (
              notices.map((n) => (
                <div 
                  key={n.id} 
                  className={`bg-card border p-5 rounded-xl text-xs space-y-3 relative hover-lift ${
                    n.is_pinned 
                      ? 'border-yellow-300 bg-yellow-50/5' 
                      : 'border-card-border'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider border ${getCategoryBadgeColor(n.category)}`}>
                        {n.category}
                      </span>
                      <span className="text-[10px] text-text-muted font-bold flex items-center gap-0.5">
                        <Calendar size={11} /> {new Date(n.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 z-10">
                      <button
                        onClick={() => handleTogglePin(n.id)}
                        className={`p-1.5 rounded-lg border cursor-pointer hover:bg-slate-50 transition-colors ${
                          n.is_pinned 
                            ? 'text-yellow-600 bg-yellow-100 border-yellow-300' 
                            : 'text-text-muted border-border'
                        }`}
                        title={n.is_pinned ? 'Unpin from Top' : 'Pin to Top'}
                      >
                        <Pin size={12} className={n.is_pinned ? 'fill-yellow-600' : ''} />
                      </button>
                      <button
                        onClick={() => handleDelete(n.id)}
                        className="p-1.5 rounded-lg border border-danger/20 text-danger bg-danger-light/10 hover:bg-danger hover:text-white transition-colors cursor-pointer"
                        title="Delete Announcement"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-foreground pr-16">{n.title}</h4>
                    <p className="text-text-muted mt-2 leading-relaxed whitespace-pre-wrap">{n.content}</p>
                  </div>

                  {n.attachment_url && (
                    <div className="pt-2 text-right">
                      <a 
                        href={n.attachment_url} 
                        target="_blank" 
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-primary hover:underline cursor-pointer"
                      >
                        Download attachment link
                      </a>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p className="text-xs text-text-muted italic py-6 text-center border border-dashed rounded-xl p-4 bg-card">No announcements posted.</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
