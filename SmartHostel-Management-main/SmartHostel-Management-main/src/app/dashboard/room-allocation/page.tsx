"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { User } from "../../types";
import { Bed, Users, Info, ChevronRight, HelpCircle, ChevronDown, ChevronUp } from "lucide-react";
import RoomFloorMap from "../../components/RoomFloorMap";

interface BedInfo {
  id: number;
  bed_code: string;
  status: 'vacant' | 'occupied' | 'reserved' | 'maintenance' | 'pending';
  student: User | null;
}

interface Room {
  id: number;
  room_number: string;
  room_type: '4-sharing' | '5-sharing';
  monthly_fee: number;
  status: 'active' | 'maintenance' | 'inactive';
  beds: BedInfo[];
}

export default function StudentRoomAllocationPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [expandedRoomNumber, setExpandedRoomNumber] = useState<string | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const fetchRooms = async (): Promise<Room[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/rooms', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch rooms');
    return res.json();
  };

  const { data: rooms, isLoading, error } = useQuery<Room[]>({
    queryKey: ['rooms'],
    queryFn: fetchRooms,
    enabled: !!user
  });

  const myBed = rooms
    ? rooms
        .flatMap(r => r.beds.map(b => ({ ...b, room_number: r.room_number, room_type: r.room_type })))
        .find(b => b.student?.id === user?.id)
    : null;

  const handleBookBed = async (bedId: number, bedCode: string, bedStatus: string) => {
    if (bedStatus !== 'vacant') return;
    if (!user) return;

    if (myBed) {
      alert("You already have an active room allocation. If you wish to request a room transfer, please contact the warden.");
      return;
    }

    if (!confirm(`Are you sure you want to book Bed ${bedCode} in Room ${expandedRoomNumber}?`)) {
      return;
    }

    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:5000/api/rooms/book', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ bedId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Booking failed');

      alert(`Bed ${bedCode} in Room ${expandedRoomNumber} has been successfully allocated to you!`);
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['roomLayout', expandedRoomNumber] });
    } catch (err: any) {
      alert(err.message || 'Server error booking bed.');
    }
  };

  const getBedStatusColor = (status: BedInfo['status'], isMyBed: boolean) => {
    if (isMyBed) return 'bg-primary text-white border-primary shadow-sm shadow-primary/30';
    switch (status) {
      case 'occupied': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'reserved': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'maintenance': return 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed';
      case 'pending': return 'bg-blue-100 text-blue-700 border-blue-200';
      default: return 'bg-emerald-100 text-emerald-700 border-emerald-200'; // vacant
    }
  };

  const getBedTooltip = (bed: BedInfo, isMyBed: boolean) => {
    if (isMyBed) return "Your assigned bed space!";
    switch (bed.status) {
      case 'occupied': return `Occupied by: ${bed.student?.name || 'Student'}`;
      case 'reserved': return 'Reserved bed space';
      case 'maintenance': return 'Under maintenance';
      case 'pending': return 'Awaiting payment verification';
      default: return 'Vacant - Available for allocation';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-44 bg-border/40 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-extrabold text-foreground">
            Room Allocation Matrix
          </h1>
          <p className="text-text-muted font-medium mt-1">
            Real-time visual map of all rooms and bed availability.
          </p>
        </div>
        
        {!myBed && (
          <Link 
            href="/dashboard/fees" 
            className="px-5 py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-primary-hover hover-lift shadow-sm text-sm transition-all"
          >
            Apply for Room Allocation
          </Link>
        )}
      </div>

      {error && (
        <div className="p-4 bg-danger-light text-danger border border-red-200 rounded-xl font-medium">
          ⚠️ Error loading rooms data. Please try again.
        </div>
      )}

      {/* Status Legends */}
      <div className="bg-card border border-card-border p-4 rounded-xl flex flex-wrap gap-4 text-xs font-semibold">
        <div className="flex items-center space-x-2">
          <span className="w-3.5 h-3.5 rounded bg-emerald-100 border border-emerald-200 inline-block" />
          <span className="text-text-muted">Vacant</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-3.5 h-3.5 rounded bg-purple-100 border border-purple-200 inline-block" />
          <span className="text-text-muted">Occupied</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-3.5 h-3.5 rounded bg-blue-100 border border-blue-200 inline-block" />
          <span className="text-text-muted">Pending Approval</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-3.5 h-3.5 rounded bg-yellow-100 border border-yellow-200 inline-block" />
          <span className="text-text-muted">Reserved</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-3.5 h-3.5 rounded bg-slate-100 border border-slate-200 inline-block" />
          <span className="text-text-muted">Maintenance</span>
        </div>
        <div className="flex items-center space-x-2 ml-auto">
          <span className="w-3.5 h-3.5 rounded bg-primary shadow-sm inline-block" />
          <span className="text-foreground">Your Allocated Bed</span>
        </div>
      </div>

      {/* Student Personal Bed Alert */}
      {myBed ? (
        <div className="bg-primary-light/30 border border-primary/20 p-5 rounded-2xl flex items-start space-x-4">
          <div className="p-2.5 bg-primary text-white rounded-xl">
            <Bed size={22} />
          </div>
          <div>
            <h3 className="font-bold text-foreground text-base">Your Active Room Allocation</h3>
            <p className="text-sm text-text-muted mt-0.5">
              You are currently checked into <span className="font-bold text-foreground">Room {myBed.room_number}</span> at bed space <span className="font-bold text-foreground">Bed {myBed.bed_code}</span>. 
              Your sharing preference is <span className="capitalize font-bold text-foreground">{myBed.room_type.replace('-', ' ')}</span>.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-warning-light/30 border border-warning/20 p-5 rounded-2xl flex items-start space-x-4">
          <div className="p-2.5 bg-warning text-white rounded-xl">
            <Info size={22} />
          </div>
          <div>
            <h3 className="font-bold text-foreground text-base">No Bed Allocation Detected</h3>
            <p className="text-sm text-text-muted mt-0.5">
              You haven't been assigned a bed yet. Please submit your fee payment confirmation sheet in the <Link href="/dashboard/fees" className="text-primary hover:underline font-bold">Fee Portal</Link>. Once approved, you can select and book any vacant bed inside your paid category directly from the blueprint map.
            </p>
          </div>
        </div>
      )}

      {/* Visual Room Matrix Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {rooms && rooms.map((room) => {
          const occupiedCount = room.beds.filter(b => b.status === 'occupied').length;
          const isExpanded = expandedRoomNumber === room.room_number;
          
          return (
            <div 
              key={room.id} 
              className={`bg-card border p-6 rounded-2xl shadow-sm flex flex-col justify-between relative overflow-hidden transition-all duration-300 ${
                room.beds.some(b => b.student?.id === user?.id) 
                  ? 'border-primary shadow-md shadow-primary/5' 
                  : 'border-card-border'
              } ${isExpanded ? 'col-span-1 md:col-span-2 lg:col-span-3' : 'hover-lift'}`}
            >
              {/* Card Ribbon for own room */}
              {room.beds.some(b => b.student?.id === user?.id) && (
                <div className="absolute top-0 right-0 bg-primary text-white text-[9px] font-extrabold uppercase px-3 py-1 rounded-bl-xl tracking-wider z-20">
                  Your Room
                </div>
              )}

              <div>
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="text-2xl font-display font-extrabold text-foreground">Room {room.room_number}</h3>
                    <p className="text-xs text-text-muted font-bold capitalize mt-0.5">{room.room_type.replace('-', ' ')}</p>
                  </div>
                  <div className="text-right text-xs">
                    <span className="font-bold text-foreground">{occupiedCount} / {room.beds.length}</span>
                    <p className="text-text-muted font-medium">Beds Filled</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-text-muted mb-6">
                  <div className="flex items-center space-x-2">
                    <Users size={14} />
                    <span className="font-medium">Monthly Fee: ₹{room.monthly_fee}</span>
                  </div>
                  <button
                    onClick={() => setExpandedRoomNumber(isExpanded ? null : room.room_number)}
                    className="flex items-center text-primary font-bold hover:underline cursor-pointer gap-0.5 text-xs"
                  >
                    {isExpanded ? (
                      <>Hide Blueprint <ChevronUp size={14} /></>
                    ) : (
                      <>View Blueprint <ChevronDown size={14} /></>
                    )}
                  </button>
                </div>
              </div>

              {isExpanded ? (
                <div className="mt-4 pt-4 border-t border-border animate-fade-in space-y-4">
                  <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider">
                    Interactive Spatial Blueprint Layout
                  </h4>
                  <RoomFloorMap 
                    roomNumber={room.room_number} 
                    currentUserId={user?.id}
                    onBedSelect={handleBookBed}
                  />
                </div>
              ) : (
                /* Visual Beds Container */
                <div className="mt-auto">
                  <p className="text-xs font-bold text-text-muted uppercase tracking-wider mb-2.5">Bed Layout</p>
                  <div className="flex flex-wrap gap-2.5">
                    {room.beds.map((bed) => {
                      const isMyBed = bed.student?.id === user?.id;
                      return (
                        <div
                          key={bed.id}
                          className={`flex-1 min-w-[45px] py-3 border text-center rounded-xl font-bold text-xs uppercase transition-all duration-200 group relative ${getBedStatusColor(bed.status, isMyBed)}`}
                          title={getBedTooltip(bed, isMyBed)}
                        >
                          {bed.bed_code}
                          
                          {/* Custom hover tooltip */}
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[150px] bg-slate-800 text-white text-[10px] py-1 px-2.5 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 z-10 shadow-lg leading-snug">
                            {getBedTooltip(bed, isMyBed)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
