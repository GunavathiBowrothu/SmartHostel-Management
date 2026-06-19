// components/PaymentCard.tsx
"use client";

import { useState } from "react";

type PaymentCardProps = {
  paymentId: number;
  studentName: string;
  roomType: string;
  amount: string | number;
  upiId: string;
  date: string;
  screenshotUrl: string;
  initialStatus: 'pending' | 'completed' | 'rejected';
  onStatusUpdated?: () => void;
};

const statusStyles = {
  pending: 'bg-warning-light text-warning border border-amber-300',
  completed: 'bg-success-light text-success border border-emerald-300',
  rejected: 'bg-danger-light text-danger border border-red-300',
};

const statusLabels = {
  pending: 'Pending Verification',
  completed: 'Approved / Completed',
  rejected: 'Rejected',
};

const PaymentCard = ({ 
  paymentId, 
  studentName, 
  roomType,
  amount,
  upiId, 
  date, 
  screenshotUrl,
  initialStatus,
  onStatusUpdated
}: PaymentCardProps) => {
  const [status, setStatus] = useState<'pending' | 'completed' | 'rejected'>(initialStatus);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUpdateStatus = async (newStatus: 'completed' | 'rejected', notes?: string) => {
    setError('');
    setLoading(true);
    const token = localStorage.getItem('token');
    
    if (!token) {
      setError('Admin token not found. Please log in again.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`http://localhost:5000/api/payments/${paymentId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus, notes: notes || null }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to update status.');
      }
      
      setStatus(newStatus);
      if (onStatusUpdated) {
        onStatusUpdated();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error updating status';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-card border border-card-border p-6 rounded-2xl shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-6 hover-lift animate-fade-in">
      <div className="flex-1 space-y-1">
        <div className="flex items-center gap-3">
          <h3 className="text-xl font-display font-bold text-foreground">{studentName}</h3>
          <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full uppercase tracking-wider ${statusStyles[status]}`}>
            {statusLabels[status]}
          </span>
        </div>
        <p className="text-sm text-text-muted font-medium">
          UPI Ref ID: <span className="font-mono text-foreground font-semibold">{upiId}</span>
        </p>
        <p className="text-sm text-text-muted font-medium">
          Room Option: <span className="text-foreground font-semibold">{roomType === '5-sharing' ? '5 Sharing' : '4 Sharing'}</span>
        </p>
        <p className="text-sm text-text-muted font-medium">
          Amount Paid: <span className="text-gradient font-bold">₹{amount}</span>
        </p>
        <p className="text-xs text-text-muted">Submitted on: {date}</p>
        
        {error && (
          <div className="text-xs text-danger font-semibold bg-danger-light p-2 rounded-lg border border-red-200 mt-2">
            ⚠️ {error}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Open Screenshot in new tab */}
        <a 
          href={screenshotUrl} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary-light text-primary hover:bg-opacity-80 transition-all cursor-pointer flex items-center gap-1.5"
        >
          🔍 View Proof
        </a>

        {status === 'pending' && (
          <>
            <button 
              onClick={() => {
                const notes = prompt("Add optional approval notes/remarks:");
                handleUpdateStatus('completed', notes || undefined);
              }}
              disabled={loading}
              className="px-4 py-2 text-sm font-bold text-white bg-success rounded-lg hover:bg-emerald-600 shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? '...' : 'Approve'}
            </button>
            <button 
              onClick={() => {
                const notes = prompt("Enter reason for rejection (required):");
                if (notes === null) return;
                if (!notes.trim()) {
                  alert("A reason is required to reject a payment.");
                  return;
                }
                handleUpdateStatus('rejected', notes);
              }}
              disabled={loading}
              className="px-4 py-2 text-sm font-bold text-white bg-danger rounded-lg hover:bg-red-600 shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? '...' : 'Reject'}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentCard;