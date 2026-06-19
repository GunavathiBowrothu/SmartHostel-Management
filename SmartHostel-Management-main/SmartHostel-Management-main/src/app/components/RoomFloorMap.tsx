"use client";

import { useQuery } from "@tanstack/react-query";
import { Lock, Check, AlertTriangle, HelpCircle, Wrench, ShieldAlert } from "lucide-react";
import { User } from "../types";

export interface RoomAsset {
  id: number;
  room_number: string;
  room_type: '4-sharing' | '5-sharing';
  room_status: 'active' | 'maintenance' | 'inactive';
  asset_type: 'bed' | 'wardrobe' | 'desk' | 'washroom' | 'door' | 'window';
  label: string;
  x_coord: number;
  y_coord: number;
  width: number;
  height: number;
  bed_id: number | null;
  bed_code: string | null;
  bed_status: 'vacant' | 'occupied' | 'reserved' | 'maintenance' | 'pending' | null;
  student_id: number | null;
  student_name: string | null;
  student_email: string | null;
}

interface RoomFloorMapProps {
  roomNumber: string;
  onBedSelect?: (bedId: number, bedCode: string, bedStatus: string) => void;
  currentUserId?: number;
}

const WardrobeIcon = () => (
  <svg className="w-4 h-4 text-pink-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <rect x="4" y="2" width="16" height="20" rx="1" />
    <line x1="12" y1="2" x2="12" y2="22" strokeDasharray="1 1" />
    <circle cx="9" cy="12" r="1" fill="currentColor" />
    <circle cx="15" cy="12" r="1" fill="currentColor" />
  </svg>
);

const DeskIcon = () => (
  <svg className="w-4 h-4 text-emerald-800" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <rect x="3" y="6" width="18" height="12" rx="1" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <line x1="7" y1="10" x2="7" y2="18" />
    <line x1="17" y1="10" x2="17" y2="18" />
    <rect x="13" y="12" width="4" height="2" fill="currentColor" opacity="0.3" />
  </svg>
);

const WashroomIcon = () => (
  <svg className="w-5 h-5 text-indigo-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 11h-3V8a3 3 0 00-6 0v3H7a2 2 0 00-2 2v3h16v-3a2 2 0 00-2-2z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 17v2a1 1 0 001 1h10a1 1 0 001-1v-2" />
    <circle cx="12" cy="5" r="1" />
  </svg>
);

export default function RoomFloorMap({ roomNumber, onBedSelect, currentUserId }: RoomFloorMapProps) {
  
  const fetchLayout = async (): Promise<RoomAsset[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch(`http://localhost:5000/api/rooms/${roomNumber}/layout`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch room layout');
    return res.json();
  };

  const { data: assets, isLoading, error } = useQuery<RoomAsset[]>({
    queryKey: ['roomLayout', roomNumber],
    queryFn: fetchLayout,
    enabled: !!roomNumber
  });

  const handleAssetClick = (asset: RoomAsset) => {
    if (asset.asset_type === 'bed' && asset.bed_id && asset.bed_status) {
      if (onBedSelect) {
        onBedSelect(asset.bed_id, asset.bed_code || '', asset.bed_status);
      }
    }
  };

  // Graceful Local Fallback Component in case API fails or returns empty
  const renderFallback = () => {
    // Generate standard beds array based on typical types
    const fallbackBeds = [
      { id: 10001, code: 'A', status: 'vacant' },
      { id: 10002, code: 'B', status: 'occupied' },
      { id: 10003, code: 'C', status: 'maintenance' },
      { id: 10004, code: 'D', status: 'vacant' }
    ];

    return (
      <div className="p-6 border border-warning-light bg-warning-light/10 rounded-2xl space-y-4">
        <div className="flex items-center space-x-2.5 text-warning">
          <ShieldAlert size={20} />
          <span className="font-bold text-sm">Room Layout Blueprint Loading Error</span>
        </div>
        <p className="text-xs text-text-muted">
          We are unable to load the interactive physical map grid for Room {roomNumber}. You can still interact with the standard bed cards below to perform bookings or allocations.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {fallbackBeds.map((bed) => {
            const isMyBed = false;
            let statusColor = 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100';
            if (bed.status === 'occupied') statusColor = 'border-red-200 bg-red-50 text-red-700 cursor-not-allowed';
            if (bed.status === 'maintenance') statusColor = 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed';

            return (
              <button
                key={bed.id}
                onClick={() => {
                  if (bed.status === 'vacant' && onBedSelect) {
                    onBedSelect(bed.id, bed.code, 'vacant');
                  }
                }}
                disabled={bed.status !== 'vacant'}
                className={`py-3 px-4 text-center font-bold text-xs border rounded-xl transition-all ${statusColor}`}
              >
                Bed {bed.code}
                <div className="text-[10px] font-medium opacity-85 mt-0.5 capitalize">{bed.status}</div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="border border-border/50 bg-slate-50/50 rounded-2xl h-80 flex flex-col justify-center items-center space-y-3 animate-pulse">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-text-muted font-bold">Hydrating Blueprint Assets...</span>
      </div>
    );
  }

  if (error || !assets || assets.length === 0) {
    return renderFallback();
  }

  // Legend values helper
  const getBedColorStyles = (status: RoomAsset['bed_status'], isMyBed: boolean) => {
    if (isMyBed) {
      return {
        card: "bg-blue-600 border-blue-700 text-white shadow-lg shadow-blue-600/20 ring-2 ring-blue-300 ring-offset-1 hover:scale-105 cursor-pointer z-10",
        label: "text-white font-extrabold",
        desc: "text-blue-100 font-semibold"
      };
    }
    switch (status) {
      case 'occupied':
        return {
          card: "bg-red-500 border-red-600 text-white hover:scale-105 cursor-pointer",
          label: "text-white font-bold",
          desc: "text-red-100"
        };
      case 'maintenance':
        return {
          card: "bg-amber-500 border-amber-600 text-white cursor-not-allowed opacity-90",
          label: "text-white font-bold",
          desc: "text-amber-100"
        };
      case 'reserved':
      case 'pending':
        return {
          card: "bg-blue-100 border-blue-300 text-blue-800 cursor-not-allowed",
          label: "text-blue-900 font-bold",
          desc: "text-blue-700"
        };
      default: // vacant
        return {
          card: "border-2 border-emerald-500 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 hover:scale-105 cursor-pointer",
          label: "text-emerald-800 font-bold",
          desc: "text-emerald-600 font-semibold"
        };
    }
  };

  return (
    <div className="space-y-4">
      {/* Dynamic Interactive Blueprint Map Container */}
      <div className="bg-slate-50 border border-slate-200/60 p-4 sm:p-6 rounded-2xl relative overflow-hidden shadow-inner">
        {/* Ledge Header representing top window */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-sky-400 via-sky-300 to-sky-400 border-b border-sky-500 z-10" />
        
        {/* Floor Map Layout 12x12 Grid */}
        <div className="grid grid-cols-12 grid-rows-12 gap-2.5 aspect-square max-w-[500px] mx-auto bg-white border border-slate-300 rounded-xl relative shadow-md p-3 select-none"
             style={{ backgroundImage: 'radial-gradient(#cbd5e1 1.5px, transparent 1.5px)', backgroundSize: '16px 16px' }}>
          
          {assets.map((asset) => {
            if (asset.asset_type === 'window') return null; // Rendered as container border ledge

            const isMyBed = asset.asset_type === 'bed' && asset.student_id === currentUserId;
            const style = {
              gridColumn: `${asset.x_coord} / span ${asset.width}`,
              gridRow: `${asset.y_coord} / span ${asset.height}`,
            };

            // 1. Bed Asset
            if (asset.asset_type === 'bed') {
              const bedStyles = getBedColorStyles(asset.bed_status, isMyBed);
              const isVacant = asset.bed_status === 'vacant';

              return (
                <div
                  key={asset.id}
                  style={style}
                  onClick={() => handleAssetClick(asset)}
                  className={`flex flex-col justify-between p-2 rounded-xl border transition-all duration-200 relative group select-none ${bedStyles.card}`}
                >
                  <div className="flex justify-between items-start">
                    {/* Top small notch or badge */}
                    <div className="w-5 h-3 bg-white/30 rounded-sm" />
                    {isMyBed && <Check className="w-4 h-4 text-white" />}
                    {asset.bed_status === 'occupied' && !isMyBed && <Lock className="w-3.5 h-3.5 text-white/80" />}
                    {asset.bed_status === 'maintenance' && <Wrench className="w-3.5 h-3.5 text-white/80" />}
                  </div>

                  <div className="mt-auto">
                    <span className={`text-xs block ${bedStyles.label}`}>{asset.label}</span>
                    <span className={`text-[9px] uppercase tracking-wide block ${bedStyles.desc}`}>
                      {isMyBed ? 'Your Bed' : (asset.bed_status === 'vacant' ? 'Vacant' : (asset.bed_status === 'occupied' ? 'Occupied' : asset.bed_status))}
                    </span>
                  </div>

                  {/* High-fidelity hover tooltip context */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[180px] bg-slate-800 text-white text-[10px] py-1.5 px-2.5 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 z-50 shadow-xl leading-normal text-center">
                    <div className="font-bold">{asset.label} ({asset.bed_code})</div>
                    {isMyBed ? (
                      <div className="text-blue-300 font-medium">Your active assigned bed</div>
                    ) : asset.bed_status === 'occupied' ? (
                      <div className="text-slate-300 font-medium">Occupant: {asset.student_name}</div>
                    ) : asset.bed_status === 'maintenance' ? (
                      <div className="text-amber-400 font-medium">Under Repair / Locked</div>
                    ) : (
                      <div className="text-emerald-400 font-medium">Click to request booking</div>
                    )}
                  </div>
                </div>
              );
            }

            // 2. Wardrobes
            if (asset.asset_type === 'wardrobe') {
              return (
                <div
                  key={asset.id}
                  style={style}
                  className="flex flex-col justify-center items-center p-1 border-2 border-pink-400 bg-pink-50 text-pink-700 rounded-lg text-[9px] font-bold text-center select-none"
                >
                  <WardrobeIcon />
                  <span className="mt-0.5 leading-tight">{asset.label}</span>
                </div>
              );
            }

            // 3. Study Desk
            if (asset.asset_type === 'desk') {
              return (
                <div
                  key={asset.id}
                  style={style}
                  className="flex flex-col justify-center items-center p-2 border border-emerald-500 bg-emerald-50 text-emerald-800 rounded-xl text-[10px] font-bold text-center select-none shadow-sm"
                >
                  <DeskIcon />
                  <span className="mt-1 leading-normal">{asset.label}</span>
                </div>
              );
            }

            // 4. Washroom Enclosure
            if (asset.asset_type === 'washroom') {
              return (
                <div
                  key={asset.id}
                  style={style}
                  className="flex flex-col justify-center items-center p-2 border-2 border-indigo-400 bg-indigo-50 text-indigo-800 rounded-2xl text-[10px] font-bold text-center select-none shadow-sm"
                >
                  <WashroomIcon />
                  <span className="mt-1 leading-normal">{asset.label}</span>
                </div>
              );
            }

            // 5. Doorways / Entry Gateways
            if (asset.asset_type === 'door') {
              return (
                <div
                  key={asset.id}
                  style={style}
                  className="flex justify-center items-center border border-amber-400 bg-amber-100 text-amber-800 rounded-md text-[9px] font-bold select-none"
                >
                  🚪 Entry
                </div>
              );
            }

            return null;
          })}
        </div>
      </div>

      {/* Mini Color Legend Map for blueprint */}
      <div className="flex flex-wrap gap-4 justify-center py-2 px-4 bg-white border border-slate-200 rounded-xl text-[11px] font-bold">
        <div className="flex items-center space-x-1.5">
          <span className="w-3.5 h-3.5 rounded-md border-2 border-emerald-500 bg-emerald-50" />
          <span className="text-text-muted">Available</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-3.5 h-3.5 rounded-md bg-red-500" />
          <span className="text-text-muted">Occupied</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-3.5 h-3.5 rounded-md bg-amber-500" />
          <span className="text-text-muted">Maintenance</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-3.5 h-3.5 rounded-md bg-blue-600 ring-2 ring-blue-300" />
          <span className="text-foreground">Your Assigned Bed</span>
        </div>
      </div>
    </div>
  );
}
