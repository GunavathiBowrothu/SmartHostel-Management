// src/app/page.tsx
import Link from 'next/link';
import Navbar from './components/Navbar';

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main className="min-h-[85vh] flex flex-col items-center justify-center px-6 py-12 bg-background animate-fade-in text-center max-w-4xl mx-auto">
        
        {/* Hero Badge */}
        <span className="px-3.5 py-1 text-xs font-bold bg-primary-light text-primary rounded-full uppercase tracking-wider mb-6">
          🚀 Next-Gen Hostel Management
        </span>

        {/* Headline */}
        <h1 className="text-5xl md:text-6xl font-display font-extrabold tracking-tight text-foreground mb-4">
          Welcome to <span className="text-gradient">SmartHostel</span>
        </h1>
        
        {/* Subtitle */}
        <p className="text-lg md:text-xl text-text-muted font-medium max-w-2xl mb-10 leading-relaxed">
          The ultimate digital portal for streamlined hostel operations. Instant fee clearances, automated room allocations, and secure digital transaction receipts.
        </p>

        {/* Call to Actions */}
        <div className="flex flex-col sm:flex-row gap-4 mb-16 w-full justify-center items-center">
          <Link 
            href="/login" 
            className="w-full sm:w-auto px-8 py-3.5 bg-primary text-white font-bold rounded-xl shadow-md hover:bg-primary-hover hover-lift transition-all cursor-pointer text-base"
          >
            Portal Login
          </Link>
          <Link 
            href="/register" 
            className="w-full sm:w-auto px-8 py-3.5 border border-border text-foreground font-bold rounded-xl hover:bg-card hover-lift transition-all cursor-pointer text-base"
          >
            Create Account
          </Link>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full text-left">
          
          <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift">
            <div className="text-3xl mb-3">⚡</div>
            <h3 className="font-display font-bold text-lg text-foreground mb-1">Instant Payment</h3>
            <p className="text-sm text-text-muted">
              Scan the unified UPI QR code, upload proof, and get allocated instantly.
            </p>
          </div>

          <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift">
            <div className="text-3xl mb-3">🔒</div>
            <h3 className="font-display font-bold text-lg text-foreground mb-1">Secure Tracking</h3>
            <p className="text-sm text-text-muted">
              Database transactions and verification layers ensure complete ledger transparency.
            </p>
          </div>

          <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm hover-lift">
            <div className="text-3xl mb-3">📄</div>
            <h3 className="font-display font-bold text-lg text-foreground mb-1">Receipt Downloads</h3>
            <p className="text-sm text-text-muted">
              Download and print fully certified digital receipts upon approval.
            </p>
          </div>

        </div>

      </main>
    </>
  );
}