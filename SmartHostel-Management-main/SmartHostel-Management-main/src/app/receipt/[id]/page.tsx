// src/app/receipt/[id]/page.tsx
"use client";

import Navbar from "../../components/Navbar";
import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { Payment } from "../../types";

export default function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchReceiptDetails = async () => {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('token');
      
      if (!token) {
        setError('Authorization session not found. Please log in.');
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`http://localhost:5000/api/payments/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        const data = await res.json();

        if (!res.ok) {
          if (res.status === 403) {
            throw new Error('Access denied. You can only view your own receipts.');
          }
          throw new Error(data.message || 'Failed to fetch receipt details.');
        }

        setPayment(data);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error occurred while loading receipt.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    };

    fetchReceiptDetails();
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="container mx-auto p-6 flex flex-col justify-center items-center min-h-[70vh]">
          <div className="animate-spin h-10 w-10 text-primary mb-4" />
          <p className="text-text-muted font-medium">Retrieving receipt details...</p>
        </main>
      </>
    );
  }

  if (error || !payment) {
    return (
      <>
        <Navbar />
        <main className="container mx-auto p-6 max-w-lg mt-12">
          <div className="p-6 bg-danger-light border border-red-200 rounded-2xl text-center shadow-md">
            <h2 className="text-xl font-bold text-danger mb-2">Error Loading Receipt</h2>
            <p className="text-text-muted mb-6 text-sm">{error || 'Receipt record not found.'}</p>
            <button 
              onClick={() => router.push('/dashboard')}
              className="px-6 py-2.5 bg-primary text-white font-bold rounded-lg hover:bg-primary-hover shadow-sm hover-lift transition-all cursor-pointer"
            >
              Back to Dashboard
            </button>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <div className="print:hidden">
        <Navbar />
      </div>
      <main className="container mx-auto p-6 flex flex-col items-center py-12 animate-fade-in print:py-0">
        <div className="w-full max-w-xl bg-card border border-card-border p-8 rounded-2xl shadow-premium print:shadow-none print:border-none print:bg-white print:p-0">
          
          {/* Receipt Header */}
          <div className="text-center mb-8 border-b border-border pb-6">
            <h1 className="text-3xl font-display font-extrabold text-gradient mb-1 print:text-black">
              Payment Receipt
            </h1>
            <p className="text-text-muted font-medium print:text-gray-500">SmartHostel Fee Transaction Copy</p>
            <span className="inline-block mt-3 px-3 py-1 bg-success-light text-success border border-emerald-300 rounded-full text-xs font-bold uppercase tracking-wider print:text-emerald-700">
              Verified & Paid
            </span>
          </div>
          
          {/* Receipt Body */}
          <div className="space-y-4 text-base">
            <div className="flex justify-between border-b border-border pb-2.5">
              <span className="font-semibold text-text-muted">Receipt ID</span> 
              <span className="font-mono font-bold text-foreground">{payment.id}</span>
            </div>
            
            <div className="flex justify-between border-b border-border pb-2.5">
              <span className="font-semibold text-text-muted">Student Name</span> 
              <span className="font-bold text-foreground">{payment.student_name || 'SmartHostel Student'}</span>
            </div>

            <div className="flex justify-between border-b border-border pb-2.5">
              <span className="font-semibold text-text-muted">Room Type Allocated</span> 
              <span className="font-bold text-foreground">
                {payment.room_type === '5-sharing' ? '5 Sharing' : '4 Sharing'}
              </span>
            </div>
            
            <div className="flex justify-between border-b border-border pb-2.5">
              <span className="font-semibold text-text-muted">Payment Date</span> 
              <span className="font-semibold text-foreground">
                {new Date(payment.created_at).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </span>
            </div>
            
            <div className="flex justify-between border-b border-border pb-2.5">
              <span className="font-semibold text-text-muted">UPI Transaction Ref</span> 
              <span className="font-mono font-semibold text-foreground">{payment.upi_ref_id}</span>
            </div>
            
            <div className="flex justify-between text-2xl font-display font-extrabold text-primary pt-4 print:text-black">
              <span>Total Paid</span>
              <span>₹{payment.amount}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 space-y-3 print:hidden">
            <button 
              onClick={handlePrint}
              className="w-full py-3.5 text-lg font-bold text-white bg-primary rounded-lg hover:bg-primary-hover hover-lift shadow-md transition-all cursor-pointer flex justify-center items-center gap-2"
            >
              🖨️ Print / Download PDF
            </button>
            <button 
              onClick={() => router.push('/dashboard')}
              className="w-full py-3.5 text-lg font-bold border border-border text-text-muted rounded-lg hover:bg-background transition-all cursor-pointer flex justify-center items-center"
            >
              ← Back to Portal
            </button>
          </div>

          <div className="hidden print:block text-center mt-12 text-xs text-gray-400 border-t pt-4">
            This is an electronically generated receipt. No physical signature is required.
          </div>

        </div>
      </main>
    </>
  );
}
