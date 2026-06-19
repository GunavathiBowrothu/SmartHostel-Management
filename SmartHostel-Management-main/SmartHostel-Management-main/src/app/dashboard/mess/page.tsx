"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  Utensils, 
  Star, 
  MessageSquare, 
  Send, 
  CheckCircle, 
  Clock, 
  Info,
  Calendar,
  Sparkles
} from "lucide-react";

interface MessMenu {
  id: number;
  day_of_week: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  breakfast: string;
  lunch: string;
  snacks: string;
  dinner: string;
}

export default function StudentMessPage() {
  const [mealType, setMealType] = useState('breakfast');
  const [rating, setRating] = useState(5);
  const [comments, setComments] = useState('');
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fetch mess menu query
  const fetchMessMenu = async (): Promise<MessMenu[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/mess/menu', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch mess menu');
    return res.json();
  };

  const { data: menu, isLoading } = useQuery<MessMenu[]>({
    queryKey: ['messMenu'],
    queryFn: fetchMessMenu
  });

  const getTodayDay = () => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[new Date().getDay()];
  };

  const todayDay = getTodayDay();

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (rating < 1 || rating > 5) {
      setError('Please provide a rating between 1 and 5 stars.');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) return;

    setSubmitting(true);

    try {
      const res = await fetch('http://localhost:5000/api/mess/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          mealType,
          rating,
          comments: comments.trim() || null
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit feedback');
      }

      setSuccess('Thank you for rating today\'s food! Your feedback helps us improve.');
      setComments('');
      setRating(5);
    } catch (err: any) {
      setError(err.message || 'Server error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />
        <div className="h-48 bg-border/40 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="h-64 bg-border/40 rounded-2xl" />
          <div className="h-64 bg-border/40 rounded-2xl" />
        </div>
      </div>
    );
  }

  const sortedMenu = menu || [];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-extrabold text-foreground">
          Mess Management
        </h1>
        <p className="text-text-muted font-medium mt-1">
          Review weekly menu catalogs, submit meal reviews, and rate catering services.
        </p>
      </div>

      {/* Today's Special Card */}
      {sortedMenu.length > 0 && (
        (() => {
          const todayMenu = sortedMenu.find(m => m.day_of_week === todayDay);
          if (!todayMenu) return null;
          return (
            <div className="bg-gradient-to-r from-primary to-purple-600 p-6 rounded-2xl text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="z-10 space-y-2">
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-white/20 rounded-full text-xs font-bold uppercase tracking-wider">
                  <Sparkles size={12} /> Today's Menu Highlight
                </span>
                <h2 className="text-3xl font-display font-extrabold">{todayMenu.day_of_week}'s Delicacies</h2>
                <p className="text-sm text-white/80 font-medium">Catering delicious, hygienic, and balanced meals daily.</p>
              </div>

              <div className="z-10 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/10 text-xs">
                <div>
                  <span className="font-bold block text-white/60 mb-0.5">🌅 Breakfast</span>
                  <span className="font-semibold">{todayMenu.breakfast}</span>
                </div>
                <div>
                  <span className="font-bold block text-white/60 mb-0.5">☀️ Lunch</span>
                  <span className="font-semibold">{todayMenu.lunch}</span>
                </div>
                <div>
                  <span className="font-bold block text-white/60 mb-0.5">☕ Snacks</span>
                  <span className="font-semibold">{todayMenu.snacks}</span>
                </div>
                <div>
                  <span className="font-bold block text-white/60 mb-0.5">🌙 Dinner</span>
                  <span className="font-semibold">{todayMenu.dinner}</span>
                </div>
              </div>

              {/* Graphical background decoration */}
              <div className="absolute right-0 bottom-0 translate-y-12 translate-x-12 w-64 h-64 bg-white/5 rounded-full blur-3xl pointer-events-none" />
            </div>
          );
        })()
      )}

      {/* Main Grid: Weekly Calendar & Feedback Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Col: Weekly Menu Grid */}
        <div className="lg:col-span-2 bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-6">
          <h3 className="font-display font-extrabold text-xl flex items-center gap-2">
            <Calendar size={20} className="text-text-muted" /> Weekly Mess Menu
          </h3>

          <div className="space-y-4">
            {sortedMenu.map((day) => {
              const isToday = day.day_of_week === todayDay;
              
              return (
                <div 
                  key={day.id} 
                  className={`p-4 rounded-xl border transition-all ${
                    isToday 
                      ? 'border-primary bg-primary-light/5 shadow-sm scale-[1.01]' 
                      : 'border-card-border hover:bg-primary-light/5'
                  }`}
                >
                  <div className="flex justify-between items-center mb-3">
                    <span className={`text-sm font-bold ${isToday ? 'text-primary' : 'text-foreground'}`}>
                      {day.day_of_week} {isToday && '✨ (Today)'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="font-bold text-text-muted block">Breakfast</span>
                      <span className="text-foreground mt-0.5 block">{day.breakfast}</span>
                    </div>
                    <div>
                      <span className="font-bold text-text-muted block">Lunch</span>
                      <span className="text-foreground mt-0.5 block">{day.lunch}</span>
                    </div>
                    <div>
                      <span className="font-bold text-text-muted block">Snacks & Tea</span>
                      <span className="text-foreground mt-0.5 block">{day.snacks}</span>
                    </div>
                    <div>
                      <span className="font-bold text-text-muted block">Dinner</span>
                      <span className="text-foreground mt-0.5 block">{day.dinner}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Col: Feedbacks & Ratings */}
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm flex flex-col justify-start space-y-6 h-fit">
          <h3 className="font-display font-extrabold text-xl flex items-center gap-2">
            ⭐ Rate Today's Meals
          </h3>

          <form onSubmit={handleFeedbackSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Select Meal
              </label>
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value)}
                className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
              >
                <option value="breakfast">🌅 Breakfast</option>
                <option value="lunch">☀️ Lunch</option>
                <option value="snacks">☕ Evening Snacks</option>
                <option value="dinner">🌙 Dinner</option>
              </select>
            </div>

            {/* Interactive Star Selection */}
            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-2">
                Food Quality Rating
              </label>
              <div className="flex items-center space-x-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = hoverRating !== null ? star <= hoverRating : star <= rating;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(null)}
                      className="text-yellow-400 focus:outline-none transform hover:scale-125 transition-transform cursor-pointer"
                    >
                      <Star 
                        size={32} 
                        fill={filled ? 'currentColor' : 'transparent'} 
                        stroke="currentColor" 
                        strokeWidth={1.5}
                      />
                    </button>
                  );
                })}
                <span className="text-sm font-bold text-text-muted ml-3">
                  {rating} Star{rating > 1 ? 's' : ''}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                Review Comments (Optional)
              </label>
              <textarea
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Give constructive feedback (e.g. Salt level, spiciness, cooking quality)..."
                rows={4}
                className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm leading-relaxed"
              />
            </div>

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
              disabled={submitting}
              className="w-full py-3 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl hover-lift text-sm transition-all flex justify-center items-center cursor-pointer disabled:opacity-50"
            >
              <Send size={14} className="mr-2" />
              {submitting ? 'Submitting Review...' : 'Submit Food Review'}
            </button>
          </form>

          <div className="bg-primary-light/20 border border-primary/10 p-4 rounded-xl text-xs flex items-start space-x-2 text-text-muted">
            <Info size={16} className="text-primary mt-0.5 shrink-0" />
            <p className="leading-normal">
              Your feedback is aggregated anonymously for warden evaluations, helping ensure catering contractors maintain maximum taste and health standards.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
