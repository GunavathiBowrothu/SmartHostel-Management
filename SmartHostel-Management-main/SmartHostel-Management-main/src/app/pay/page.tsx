// app/pay/page.tsx
"use client";

import Navbar from "../components/Navbar";
import Image from "next/image";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function PayPage() {
  const router = useRouter();
  const [roomType, setRoomType] = useState('5-sharing');
  const [upiRefId, setUpiRefId] = useState('');
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string>('');
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const fee = roomType === '5-sharing' ? 5000 : 5500;

  // Authorization check on load
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (!storedUser || !token) {
      router.push('/login');
      return;
    }
  }, [router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files ? e.target.files[0] : null;
    
    if (!file) {
      setScreenshot(null);
      setScreenshotPreview('');
      return;
    }

    // Client-side MIME checking
    if (!file.type.match('image.*')) {
      setError('Please upload a valid image file (PNG, JPG, or JPEG) only.');
      e.target.value = '';
      return;
    }

    // Limit to 10MB
    if (file.size > 10 * 1024 * 1024) {
      setError('File size exceeds the 10MB limit.');
      e.target.value = '';
      return;
    }

    setScreenshot(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setScreenshotPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedUpiRef = upiRefId.trim();

    if (!screenshot) {
      setError('Please upload a transaction screenshot proof.');
      return;
    }

    if (!/^\d{12}$/.test(trimmedUpiRef)) {
      setError('UPI Transaction ID must be exactly a 12-digit number.');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      setError('Session expired. Redirecting to login...');
      setTimeout(() => router.push('/login'), 2000);
      return;
    }

    setLoading(true);

    const formData = new FormData();
    formData.append('roomType', roomType);
    formData.append('amount', fee.toString());
    formData.append('upiRefId', trimmedUpiRef);
    formData.append('screenshot', screenshot);

    try {
      const res = await fetch('http://localhost:5000/api/payments/submit', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit payment details');
      }

      setSuccess('Payment receipt submitted successfully! Redirecting to your dashboard...');
      setTimeout(() => router.push('/dashboard'), 2000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Server connection error. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="container mx-auto p-6 flex justify-center max-w-4xl animate-fade-in py-12">
        <div className="w-full bg-card border border-card-border p-8 rounded-2xl shadow-premium grid grid-cols-1 md:grid-cols-5 gap-8">
          
          {/* QR Code and Info Left Column */}
          <div className="md:col-span-2 flex flex-col justify-center items-center text-center bg-background p-6 rounded-xl border border-border">
            <Image 
              src="/qr-code.png" 
              alt="UPI QR Code" 
              width={200} 
              height={200} 
              className="rounded-lg border-2 border-primary animate-pulse-subtle shadow-md"
            />
            <h3 className="mt-4 font-display font-bold text-lg text-foreground">Scan & Pay</h3>
            <p className="text-xs text-text-muted max-w-xs mt-1">
              Scan this QR using PhonePe, GPay, Paytm, or any banking app to clear your dues.
            </p>
            <div className="mt-6 p-4 bg-primary-light text-primary rounded-xl w-full">
              <span className="block text-xs font-semibold uppercase tracking-wider text-text-muted">Total Dues</span>
              <span className="text-3xl font-display font-extrabold">₹{fee}</span>
            </div>
          </div>

          {/* Submission Form Right Column */}
          <div className="md:col-span-3">
            <h1 className="text-3xl font-display font-extrabold text-gradient mb-1">Make Payment</h1>
            <p className="text-text-muted text-sm font-medium mb-6">Submit transaction details for admin approval</p>
            
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="roomType" className="block text-sm font-semibold text-text-muted mb-1.5">
                  Select Room Allocation Type
                </label>
                <select 
                  id="roomType" 
                  value={roomType} 
                  onChange={(e) => setRoomType(e.target.value)} 
                  className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  disabled={loading}
                >
                  <option value="5-sharing">5 Sharing (₹5000 / month)</option>
                  <option value="4-sharing">4 Sharing (₹5500 / month)</option>
                </select>
              </div>

              <div>
                <label htmlFor="upiId" className="block text-sm font-semibold text-text-muted mb-1.5">
                  UPI Transaction ID (12 Digits)
                </label>
                <input 
                  type="text" 
                  id="upiId" 
                  value={upiRefId} 
                  onChange={(e) => { setUpiRefId(e.target.value); setError(''); }} 
                  placeholder="e.g. 302837194827" 
                  className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all font-mono"
                  required 
                  disabled={loading}
                />
              </div>

              <div>
                <label htmlFor="screenshot" className="block text-sm font-semibold text-text-muted mb-1.5">
                  Upload Screenshot Proof
                </label>
                <input 
                  type="file" 
                  id="screenshot" 
                  accept="image/*"
                  onChange={handleFileChange} 
                  className="w-full text-sm text-text-muted file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary-light file:text-primary hover:file:bg-opacity-80 cursor-pointer disabled:opacity-50" 
                  required
                  disabled={loading}
                />
              </div>

              {/* Upload Image Preview */}
              {screenshotPreview && (
                <div className="mt-3 p-2 border border-border rounded-xl bg-background flex justify-center items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src={screenshotPreview} 
                    alt="Screenshot Preview" 
                    className="max-h-48 rounded-lg shadow-sm border border-border object-contain"
                  />
                </div>
              )}

              {/* Feedback Alert Panels */}
              {error && (
                <div className="p-3 text-sm text-danger bg-danger-light rounded-lg font-medium border border-red-200">
                  ⚠️ {error}
                </div>
              )}

              {success && (
                <div className="p-3 text-sm text-success bg-success-light rounded-lg font-medium border border-emerald-200">
                  ✅ {success}
                </div>
              )}

              <button 
                type="submit" 
                disabled={loading}
                className="w-full py-3.5 text-lg font-bold text-white bg-success rounded-lg hover:bg-emerald-600 hover-lift shadow-md transition-all flex justify-center items-center cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center space-x-2">
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Submitting details...</span>
                  </span>
                ) : (
                  'Submit for Verification'
                )}
              </button>
            </form>
          </div>

        </div>
      </main>
    </>
  );
}