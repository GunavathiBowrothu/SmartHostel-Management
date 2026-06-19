"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Utensils, 
  Star, 
  Calendar, 
  TrendingUp, 
  MessageSquare, 
  Plus, 
  Save, 
  CheckCircle,
  HelpCircle,
  BarChart2
} from "lucide-react";

interface MealSummary {
  meal_type: 'breakfast' | 'lunch' | 'snacks' | 'dinner';
  avg_rating: string | number;
  total_feedbacks: number;
}

interface FeedLog {
  id: number;
  student_id: number;
  meal_type: string;
  rating: number;
  comments: string | null;
  created_at: string;
  student_name: string;
}

interface AnalyticsData {
  summary: MealSummary[];
  feedbacks: FeedLog[];
}

export default function AdminMessPage() {
  const queryClient = useQueryClient();
  const [adminUser, setAdminUser] = useState<any | null>(null);

  // Form State
  const [dayOfWeek, setDayOfWeek] = useState('Monday');
  const [breakfast, setBreakfast] = useState('');
  const [lunch, setLunch] = useState('');
  const [snacks, setSnacks] = useState('');
  const [dinner, setDinner] = useState('');

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setAdminUser(JSON.parse(storedUser));
    }
  }, []);

  // React Query Fetchers
  const fetchMenu = async () => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/mess/menu', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to load mess menu');
    return res.json();
  };

  const fetchAnalytics = async (): Promise<AnalyticsData> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/mess/feedback/analytics', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to load mess analytics');
    return res.json();
  };

  const { data: menuList } = useQuery<any[]>({
    queryKey: ['adminMessMenu'],
    queryFn: fetchMenu,
    enabled: !!adminUser
  });

  const { data: analytics, isLoading: isAnalyticsLoading } = useQuery<AnalyticsData>({
    queryKey: ['adminMessAnalytics'],
    queryFn: fetchAnalytics,
    enabled: !!adminUser
  });

  // Pull existing day menu details into form if day changes
  useEffect(() => {
    if (menuList && menuList.length > 0) {
      const match = menuList.find(m => m.day_of_week === dayOfWeek);
      if (match) {
        setBreakfast(match.breakfast || '');
        setLunch(match.lunch || '');
        setSnacks(match.snacks || '');
        setDinner(match.dinner || '');
      } else {
        setBreakfast('');
        setLunch('');
        setSnacks('');
        setDinner('');
      }
    }
  }, [dayOfWeek, menuList]);

  const handleMenuSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!breakfast.trim() || !lunch.trim() || !snacks.trim() || !dinner.trim()) {
      setFormError('Please enter menus for all meal classes.');
      return;
    }

    setSubmitting(true);
    const token = localStorage.getItem('token');

    try {
      const res = await fetch('http://localhost:5000/api/mess/menu', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          dayOfWeek,
          breakfast: breakfast.trim(),
          lunch: lunch.trim(),
          snacks: snacks.trim(),
          dinner: dinner.trim()
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Menu save failed');

      setFormSuccess(`Mess menu for ${dayOfWeek} updated and broadcasted!`);
      queryClient.invalidateQueries({ queryKey: ['adminMessMenu'] });
    } catch (err: any) {
      setFormError(err.message || 'Server error saving menu.');
    } finally {
      setSubmitting(false);
    }
  };

  const getMealRating = (meal: string) => {
    if (!analytics || !analytics.summary) return 0;
    const match = analytics.summary.find(s => s.meal_type === meal);
    return match ? Number(match.avg_rating) : 0;
  };

  const getMealCount = (meal: string) => {
    if (!analytics || !analytics.summary) return 0;
    const match = analytics.summary.find(s => s.meal_type === meal);
    return match ? match.total_feedbacks : 0;
  };

  if (isAnalyticsLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="h-64 bg-border/40 rounded-2xl" />
          <div className="h-64 bg-border/40 rounded-2xl" />
        </div>
      </div>
    );
  }

  const feeds = analytics?.feedbacks || [];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-extrabold text-foreground">
          Mess Management
        </h1>
        <p className="text-text-muted font-medium mt-1">
          Edit weekly mess programs and review student feedback analytics.
        </p>
      </div>

      {/* Main Grid split */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        
        {/* Left: Menu Updater Form */}
        <div className="lg:col-span-2 bg-card border border-card-border p-6 rounded-2xl shadow-sm h-fit">
          <h3 className="font-display font-bold text-lg text-foreground border-b border-border pb-3 flex items-center gap-2 mb-4">
            <Calendar size={18} className="text-primary" /> Update Weekly Menu
          </h3>

          <form onSubmit={handleMenuSubmit} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Choose Day of Week
              </label>
              <select
                value={dayOfWeek}
                onChange={(e) => { setDayOfWeek(e.target.value); setFormSuccess(''); setFormError(''); }}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs font-bold"
              >
                <option value="Monday">Monday</option>
                <option value="Tuesday">Tuesday</option>
                <option value="Wednesday">Wednesday</option>
                <option value="Thursday">Thursday</option>
                <option value="Friday">Friday</option>
                <option value="Saturday">Saturday</option>
                <option value="Sunday">Sunday</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                🌅 Breakfast Menu
              </label>
              <input
                type="text"
                value={breakfast}
                onChange={(e) => setBreakfast(e.target.value)}
                placeholder="e.g. Idli, Sambar, Tea"
                className="w-full px-3 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs"
                required
                disabled={submitting}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                ☀️ Lunch Menu
              </label>
              <input
                type="text"
                value={lunch}
                onChange={(e) => setLunch(e.target.value)}
                placeholder="e.g. Rice, Dal, Roti, Curd"
                className="w-full px-3 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs"
                required
                disabled={submitting}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                ☕ Snacks & Tea Menu
              </label>
              <input
                type="text"
                value={snacks}
                onChange={(e) => setSnacks(e.target.value)}
                placeholder="e.g. Samosa, Chai"
                className="w-full px-3 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs"
                required
                disabled={submitting}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                🌙 Dinner Menu
              </label>
              <input
                type="text"
                value={dinner}
                onChange={(e) => setDinner(e.target.value)}
                placeholder="e.g. Roti, Mix Veg, Salad"
                className="w-full px-3 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-xs"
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
              className="w-full py-2.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-lg text-xs hover-lift transition-all cursor-pointer flex justify-center items-center gap-1.5 disabled:opacity-50"
            >
              <Save size={14} />
              {submitting ? 'Updating...' : 'Publish Weekly Menu'}
            </button>
          </form>
        </div>

        {/* Right: Ratings Analytics & Logs */}
        <div className="lg:col-span-3 space-y-8">
          
          {/* Average ratings */}
          <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-6">
            <h3 className="font-display font-bold text-lg text-foreground border-b border-border pb-3 flex items-center gap-2">
              <BarChart2 size={18} className="text-primary" /> Food Quality Ratings Summary
            </h3>

            <div className="grid grid-cols-2 gap-4">
              {['breakfast', 'lunch', 'snacks', 'dinner'].map((meal) => {
                const avg = getMealRating(meal);
                const count = getMealCount(meal);
                return (
                  <div key={meal} className="p-4 bg-background border border-card-border rounded-xl space-y-2">
                    <span className="text-xs font-bold text-text-muted uppercase tracking-wider capitalize block">{meal}</span>
                    <div className="flex items-center space-x-2">
                      <div className="flex text-yellow-400">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star 
                            key={s} 
                            size={12} 
                            fill={s <= Math.round(avg) ? 'currentColor' : 'transparent'} 
                            stroke="currentColor" 
                          />
                        ))}
                      </div>
                      <span className="text-sm font-extrabold text-foreground">{avg} / 5</span>
                    </div>
                    <span className="text-[10px] text-text-muted font-medium block">Based on {count} reviews</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Feedback Review Logs */}
          <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm flex flex-col justify-start space-y-4">
            <h3 className="font-display font-bold text-lg text-foreground border-b border-border pb-3 flex items-center gap-2">
              <MessageSquare size={18} className="text-primary" /> Recent Resident Comments
            </h3>

            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              {feeds.length > 0 ? (
                feeds.map((f) => (
                  <div key={f.id} className="p-3 bg-background border border-card-border rounded-xl text-xs space-y-1.5">
                    <div className="flex justify-between items-center text-[10px] font-semibold text-text-muted">
                      <span className="font-bold text-foreground">{f.student_name}</span>
                      <span className="capitalize">{f.meal_type} • {new Date(f.created_at).toLocaleDateString()}</span>
                    </div>
                    
                    <div className="flex items-center space-x-1.5">
                      <div className="flex text-yellow-400">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star 
                            key={s} 
                            size={10} 
                            fill={s <= f.rating ? 'currentColor' : 'transparent'} 
                            stroke="currentColor" 
                          />
                        ))}
                      </div>
                      <span className="text-[10px] font-bold text-foreground">({f.rating} Star)</span>
                    </div>

                    {f.comments && (
                      <p className="text-text-muted mt-1 leading-relaxed italic">
                        "{f.comments}"
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-text-muted italic py-6 text-center">No comments logged yet.</p>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
