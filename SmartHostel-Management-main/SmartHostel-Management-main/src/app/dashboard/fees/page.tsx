"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import Image from "next/image";
import { Payment } from "../../types";
import { 
  CreditCard, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Download, 
  QrCode, 
  ChevronDown, 
  ChevronUp,
  History,
  Coins
} from "lucide-react";

export default function StudentFeesPage() {
  const queryClient = useQueryClient();
  const [roomType, setRoomType] = useState('5-sharing');
  const [upiRefId, setUpiRefId] = useState('');
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string>('');
  
  const [isPayFormOpen, setIsPayFormOpen] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const fee = roomType === '5-sharing' ? 5000 : 5500;

  // React Query Fetcher
  const fetchMyPayments = async (): Promise<Payment[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/payments/my', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch payments');
    return res.json();
  };

  const { data: payments, isLoading } = useQuery<Payment[]>({
    queryKey: ['myPayments'],
    queryFn: fetchMyPayments
  });

  const latestPayment = payments && payments.length > 0 ? payments[0] : null;
  const isPaid = latestPayment?.status === 'completed';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files ? e.target.files[0] : null;
    
    if (!file) {
      setScreenshot(null);
      setScreenshotPreview('');
      return;
    }

    if (!file.type.match('image.*')) {
      setError('Please upload a valid image file (PNG, JPG, or JPEG).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be below 10MB.');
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
      setError('Please upload payment proof screenshot.');
      return;
    }

    if (!/^\d{12}$/.test(trimmedUpiRef)) {
      setError('UPI Transaction Reference ID must be exactly a 12-digit number.');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      setError('Session token not found. Please log in.');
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

      setSuccess('Payment receipt submitted successfully! Awaiting verification.');
      setUpiRefId('');
      setScreenshot(null);
      setScreenshotPreview('');
      setIsPayFormOpen(false);

      // Invalidate the react-query cache to force hot-reload payment list
      queryClient.invalidateQueries({ queryKey: ['myPayments'] });
    } catch (err: any) {
      setError(err.message || 'Server error submitting payment.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: Payment['status']) => {
    switch (status) {
      case 'completed':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-success-light text-success border border-emerald-300 uppercase tracking-wider flex items-center gap-1">
            <CheckCircle size={12} /> Approved
          </span>
        );
      case 'rejected':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-danger-light text-danger border border-red-300 uppercase tracking-wider flex items-center gap-1">
            <XCircle size={12} /> Rejected
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-warning-light text-warning border border-amber-300 uppercase tracking-wider flex items-center gap-1">
            <Clock size={12} /> Pending
          </span>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />
        <div className="h-40 bg-border/40 rounded-2xl" />
        <div className="h-64 bg-border/40 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-extrabold text-foreground">
            Fee Management
          </h1>
          <p className="text-text-muted font-medium mt-1">
            Monitor payment schedules, view invoices, and submit new term receipts.
          </p>
        </div>

        {!isPaid && (
          <button
            onClick={() => setIsPayFormOpen(!isPayFormOpen)}
            className="px-5 py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-primary-hover hover-lift shadow-sm text-sm transition-all flex items-center gap-2 cursor-pointer"
          >
            <Coins size={16} />
            {isPayFormOpen ? 'Cancel Submission' : 'Submit New Payment'}
          </button>
        )}
      </div>

      {/* Due Fee Alert Banner */}
      {!isPaid && (
        <div className="bg-danger-light/30 border border-danger/20 p-5 rounded-2xl flex items-start space-x-4">
          <div className="p-2.5 bg-danger text-white rounded-xl">
            <AlertTriangle size={22} />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-foreground text-base">Hostel Term Fees Pending</h3>
            <p className="text-sm text-text-muted mt-0.5">
              Your room fees for the current hostel term are outstanding. Please clear your dues using the QR code payment panel below to secure and retain your bed allocation.
            </p>
          </div>
        </div>
      )}

      {/* Paid Fee Alert Banner */}
      {isPaid && (
        <div className="bg-success-light/30 border border-success/20 p-5 rounded-2xl flex items-start space-x-4">
          <div className="p-2.5 bg-success text-white rounded-xl">
            <CheckCircle size={22} />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-foreground text-base">All Dues Cleared</h3>
            <p className="text-sm text-text-muted mt-0.5">
              Thank you! Your term fees have been fully cleared and verified by the administrative team. Your bed allocation is locked.
            </p>
          </div>
        </div>
      )}

      {/* Collapsible Payment Form Panel */}
      {isPayFormOpen && !isPaid && (
        <div className="bg-card border border-card-border p-8 rounded-2xl shadow-premium grid grid-cols-1 md:grid-cols-5 gap-8 animate-fade-in">
          {/* QR Code Scan and Pay */}
          <div className="md:col-span-2 flex flex-col justify-center items-center text-center bg-background p-6 rounded-xl border border-border">
            <Image 
              src="/qr-code.png" 
              alt="UPI QR Code" 
              width={180} 
              height={180} 
              className="rounded-lg border-2 border-primary shadow-sm"
            />
            <h4 className="mt-4 font-display font-bold text-base text-foreground">Scan & Pay</h4>
            <p className="text-xs text-text-muted max-w-xs mt-1">
              Scan QR code with GPay, PhonePe, Paytm, or any UPI app.
            </p>
            <div className="mt-5 p-3 bg-primary-light text-primary rounded-xl w-full">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-text-muted">Payable Amount</span>
              <span className="text-2xl font-display font-extrabold">₹{fee}</span>
            </div>
          </div>

          {/* Verification Details Form */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-xl font-display font-bold text-foreground">Submit Receipt Details</h3>
            <p className="text-xs text-text-muted font-medium">Verify your bank deposit with the hostel warden.</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                  Room Category Selection
                </label>
                <select 
                  value={roomType} 
                  onChange={(e) => setRoomType(e.target.value)} 
                  className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
                  disabled={loading}
                >
                  <option value="5-sharing">5 Sharing (₹5000 / month)</option>
                  <option value="4-sharing">4 Sharing (₹5500 / month)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                  12-Digit UPI Transaction ID
                </label>
                <input 
                  type="text" 
                  value={upiRefId} 
                  onChange={(e) => { setUpiRefId(e.target.value); setError(''); }} 
                  placeholder="e.g. 302837194827" 
                  className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent font-mono text-sm"
                  required 
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5">
                  Deposit Screenshot Proof
                </label>
                <input 
                  type="file" 
                  accept="image/*"
                  onChange={handleFileChange} 
                  className="w-full text-xs text-text-muted file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary-light file:text-primary hover:file:bg-opacity-80 cursor-pointer" 
                  required
                  disabled={loading}
                />
              </div>

              {screenshotPreview && (
                <div className="p-2 border border-border rounded-xl bg-background flex justify-center items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src={screenshotPreview} 
                    alt="Preview" 
                    className="max-h-36 rounded-lg object-contain"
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
                className="w-full py-3 bg-success hover:bg-emerald-600 text-white font-bold rounded-xl hover-lift text-sm transition-all flex justify-center items-center cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Submitting receipt...' : 'Submit Receipt for Verification'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Graphical Status Timeline */}
      {latestPayment && (
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm">
          <h3 className="font-display font-extrabold text-lg mb-6 flex items-center gap-2">
            🏁 Latest Transaction Timeline
          </h3>

          <div className="flex flex-col md:flex-row justify-between items-center relative gap-8 md:gap-4 px-4">
            {/* Horizontal timeline connector lines for desktop */}
            <div className="absolute left-1/4 right-1/4 top-1/2 -translate-y-1/2 h-0.5 bg-border z-0 hidden md:block" />

            {/* Step 1: Submission */}
            <div className="z-10 flex flex-col items-center text-center">
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm bg-success text-white shadow-md border-2 border-white">
                1
              </div>
              <span className="text-xs font-bold text-foreground mt-2.5">Receipt Deposited</span>
              <span className="text-[10px] text-text-muted mt-0.5">{new Date(latestPayment.created_at).toLocaleDateString()}</span>
            </div>

            {/* Step 2: Verification */}
            <div className="z-10 flex flex-col items-center text-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm border-2 border-white shadow-md ${
                latestPayment.status !== 'pending' 
                  ? 'bg-success text-white' 
                  : 'bg-warning text-white animate-pulse-subtle'
              }`}>
                2
              </div>
              <span className="text-xs font-bold text-foreground mt-2.5">Warden Verification</span>
              <span className="text-[10px] text-text-muted mt-0.5">
                {latestPayment.status === 'pending' ? 'Verification In-Progress' : 'Verification Complete'}
              </span>
            </div>

            {/* Step 3: Approval / Rejection */}
            <div className="z-10 flex flex-col items-center text-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm border-2 border-white shadow-md ${
                latestPayment.status === 'completed' 
                  ? 'bg-success text-white' 
                  : latestPayment.status === 'rejected' 
                    ? 'bg-danger text-white' 
                    : 'bg-slate-200 text-slate-400'
              }`}>
                3
              </div>
              <span className="text-xs font-bold text-foreground mt-2.5">Allocation Clearance</span>
              <span className="text-[10px] text-text-muted mt-0.5 capitalize">{latestPayment.status}</span>
            </div>
          </div>
        </div>
      )}

      {/* Receipts & Transaction Log */}
      <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm">
        <h3 className="font-display font-extrabold text-lg mb-6 flex items-center gap-2">
          <History size={20} className="text-text-muted" /> Receipts & Payment History
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-xs font-bold text-text-muted uppercase tracking-wider">
                <th className="pb-3">Reference ID</th>
                <th className="pb-3">Room Sharing</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">Date Submitted</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {payments && payments.length > 0 ? (
                payments.map((p) => (
                  <tr key={p.id} className="hover:bg-primary-light/5 transition-colors">
                    <td className="py-4 font-mono text-xs font-semibold text-text-muted">{p.upi_ref_id}</td>
                    <td className="py-4 font-semibold text-foreground capitalize">{p.room_type.replace('-', ' ')}</td>
                    <td className="py-4 font-bold text-foreground">₹{p.amount}</td>
                    <td className="py-4 font-medium text-text-muted">{new Date(p.created_at).toLocaleDateString()}</td>
                    <td className="py-4">{getStatusBadge(p.status)}</td>
                    <td className="py-4 text-right">
                      {p.status === 'completed' ? (
                        <Link 
                          href={`/receipt/${p.id}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:text-primary-hover hover:underline cursor-pointer"
                        >
                          <Download size={14} /> Download Receipt
                        </Link>
                      ) : (
                        <span className="text-xs text-text-muted italic">Unavailable</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-text-muted font-medium">
                    No payment history logs detected.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
