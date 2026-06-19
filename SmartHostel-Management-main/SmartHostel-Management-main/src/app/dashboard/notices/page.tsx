"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  Megaphone, 
  Search, 
  Pin, 
  Download, 
  Calendar, 
  Tag, 
  AlertOctagon, 
  HelpCircle 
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

type CategoryFilter = 'all' | Notice['category'];

export default function StudentNoticeBoardPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce search query to prevent excessive API requests
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch notices query
  const fetchNotices = async (): Promise<Notice[]> => {
    const token = localStorage.getItem('token');
    let url = 'http://localhost:5000/api/notices';
    const params = new URLSearchParams();
    
    if (categoryFilter !== 'all') {
      params.append('category', categoryFilter);
    }
    if (debouncedSearch) {
      params.append('search', debouncedSearch);
    }

    if (params.toString()) {
      url += '?' + params.toString();
    }

    const res = await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch notices');
    return res.json();
  };

  const { data: notices, isLoading } = useQuery<Notice[]>({
    queryKey: ['notices', categoryFilter, debouncedSearch],
    queryFn: fetchNotices
  });

  const getCategoryColor = (category: Notice['category']) => {
    switch (category) {
      case 'emergency': return 'bg-red-100 text-red-700 border-red-200';
      case 'fee': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'events': return 'bg-indigo-100 text-primary border-indigo-200';
      case 'hostel': return 'bg-purple-100 text-purple-700 border-purple-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200'; // general
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />
        <div className="h-12 bg-border/40 rounded-xl mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 4].map(i => (
            <div key={i} className="h-44 bg-border/40 rounded-2xl" />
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
          Notice Board
        </h1>
        <p className="text-text-muted font-medium mt-1">
          Stay up-to-date with official warden orders, emergency notifications, and events.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center bg-card border border-card-border p-4 rounded-2xl shadow-sm">
        
        {/* Search Input */}
        <div className="relative w-full md:max-w-xs">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notices..."
            className="w-full pl-10 pr-4 py-2 border border-border rounded-xl bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2 overflow-x-auto w-full md:w-auto">
          {(['all', 'general', 'hostel', 'fee', 'emergency', 'events'] as CategoryFilter[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setCategoryFilter(tab)}
              className={`px-3 py-1.5 rounded-lg border font-semibold text-xs capitalize transition-all cursor-pointer ${
                categoryFilter === tab
                  ? 'bg-primary text-white border-primary shadow-sm shadow-primary/20'
                  : 'bg-background text-text-muted border-border hover:text-foreground hover:bg-slate-50'
              }`}
            >
              {tab === 'all' ? 'All Bulletins' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Notices Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {notices && notices.length > 0 ? (
          notices.map((n) => (
            <div 
              key={n.id} 
              className={`bg-card border p-6 rounded-2xl shadow-sm flex flex-col justify-between hover-lift relative overflow-hidden ${
                n.is_pinned 
                  ? 'border-yellow-300 bg-yellow-50/5' 
                  : 'border-card-border'
              }`}
            >
              {/* Pinned notice indicator */}
              {n.is_pinned && (
                <div className="absolute top-0 right-0 bg-yellow-100 text-yellow-800 text-[10px] font-bold uppercase px-3 py-1.5 rounded-bl-xl tracking-wider flex items-center gap-1 shadow-sm border-l border-b border-yellow-200 z-10 animate-pulse-subtle">
                  <Pin size={10} className="fill-yellow-600 stroke-yellow-700" />
                  Pinned
                </div>
              )}

              <div>
                <div className="flex items-center space-x-2.5 mb-3">
                  <span className={`px-2.5 py-0.5 text-[9px] font-extrabold uppercase border rounded tracking-wider ${getCategoryColor(n.category)}`}>
                    {n.category}
                  </span>
                  <span className="text-[10px] text-text-muted font-bold flex items-center gap-1">
                    <Calendar size={11} /> {new Date(n.created_at).toLocaleDateString()}
                  </span>
                </div>

                <h3 className="text-xl font-display font-bold text-foreground mb-3 pr-16">{n.title}</h3>
                <p className="text-xs text-text-muted leading-relaxed whitespace-pre-wrap">{n.content}</p>
              </div>

              {/* Notice Footer */}
              <div className="mt-6 pt-4 border-t border-border flex justify-between items-center text-xs">
                <span className="text-text-muted font-semibold">
                  By: <span className="font-bold text-foreground">{n.creator_name}</span>
                </span>
                
                {n.attachment_url && (
                  <a 
                    href={n.attachment_url} 
                    target="_blank" 
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-primary hover:text-primary-hover hover:underline cursor-pointer"
                  >
                    <Download size={14} /> Attachment
                  </a>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="bg-card border border-card-border p-12 text-center rounded-2xl shadow-sm col-span-2">
            <p className="text-text-muted font-medium text-base">
              No bulletins or announcements found matching this criteria.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
