"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Bed, 
  Users, 
  Wrench, 
  Lock, 
  Unlock, 
  LogOut, 
  RefreshCw, 
  CheckCircle,
  X,
  User as UserIcon,
  Search,
  Activity,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import RoomFloorMap from "../../components/RoomFloorMap";

interface StudentInfo {
  id: number;
  name: string;
  email: string;
  room_number?: string;
  bed_code?: string;
}

interface BedInfo {
  id: number;
  bed_code: string;
  status: 'vacant' | 'occupied' | 'reserved' | 'maintenance' | 'pending';
  student: StudentInfo | null;
}

interface Room {
  id: number;
  room_number: string;
  room_type: '4-sharing' | '5-sharing';
  monthly_fee: number;
  status: 'active' | 'maintenance' | 'inactive';
  beds: BedInfo[];
}

export default function AdminRoomManagementPage() {
  const queryClient = useQueryClient();
  const [adminUser, setAdminUser] = useState<any | null>(null);
  const [expandedRoomNumber, setExpandedRoomNumber] = useState<string | null>(null);
  
  // Modals & Selections State
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [selectedBed, setSelectedBed] = useState<BedInfo | null>(null);
  const [activeModal, setActiveModal] = useState<'details' | 'allocate' | 'transfer' | null>(null);
  
  const [allocateStudentId, setAllocateStudentId] = useState('');
  const [transferTargetBedId, setTransferTargetBedId] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setAdminUser(JSON.parse(storedUser));
    }
  }, []);

  // React Query Fetchers
  const fetchRooms = async (): Promise<Room[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/rooms', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch rooms');
    return res.json();
  };

  const fetchStudents = async (): Promise<StudentInfo[]> => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/admin/students', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch students');
    return res.json();
  };

  const { data: rooms, isLoading: isRoomsLoading } = useQuery<Room[]>({
    queryKey: ['adminRooms'],
    queryFn: fetchRooms,
    enabled: !!adminUser
  });

  const { data: students, isLoading: isStudentsLoading } = useQuery<StudentInfo[]>({
    queryKey: ['adminStudentsList'],
    queryFn: fetchStudents,
    enabled: !!adminUser
  });

  const handleBedClick = (room: Room, bed: BedInfo) => {
    setSelectedRoom(room);
    setSelectedBed(bed);
    setActiveModal('details');
    setActionError('');
    setActionSuccess('');
  };

  const closeModal = () => {
    setActiveModal(null);
    setSelectedRoom(null);
    setSelectedBed(null);
    setAllocateStudentId('');
    setTransferTargetBedId('');
    setStudentSearch('');
    setActionError('');
    setActionSuccess('');
  };

  // 1. Allocate bed
  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocateStudentId || !selectedBed) return;

    setActionLoading(true);
    setActionError('');
    setActionSuccess('');

    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:5000/api/rooms/allocate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          studentId: parseInt(allocateStudentId),
          bedId: selectedBed.id
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Allocation failed');

      setActionSuccess('Bed allocated successfully!');
      queryClient.invalidateQueries({ queryKey: ['adminRooms'] });
      queryClient.invalidateQueries({ queryKey: ['adminStudentsList'] });
      setTimeout(closeModal, 1500);
    } catch (err: any) {
      setActionError(err.message || 'Server error allocating bed.');
    } finally {
      setActionLoading(false);
    }
  };

  // 2. Transfer student
  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBed || !selectedBed.student || !transferTargetBedId) return;

    setActionLoading(true);
    setActionError('');
    setActionSuccess('');

    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:5000/api/rooms/transfer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          studentId: selectedBed.student.id,
          newBedId: parseInt(transferTargetBedId)
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Transfer failed');

      setActionSuccess('Student transferred successfully!');
      queryClient.invalidateQueries({ queryKey: ['adminRooms'] });
      setTimeout(closeModal, 1500);
    } catch (err: any) {
      setActionError(err.message || 'Server error transferring student.');
    } finally {
      setActionLoading(false);
    }
  };

  // 3. Checkout Release bed
  const handleRelease = async () => {
    if (!selectedBed) return;

    setActionLoading(true);
    setActionError('');
    setActionSuccess('');

    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:5000/api/rooms/release', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ bedId: selectedBed.id })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Checkout failed');

      setActionSuccess('Checkout processed, bed space is now vacant.');
      queryClient.invalidateQueries({ queryKey: ['adminRooms'] });
      queryClient.invalidateQueries({ queryKey: ['adminStudentsList'] });
      setTimeout(closeModal, 1500);
    } catch (err: any) {
      setActionError(err.message || 'Server error releasing bed.');
    } finally {
      setActionLoading(false);
    }
  };

  // 4. Lock / unlock maintenance
  const handleLockToggle = async (action: 'lock' | 'unlock') => {
    if (!selectedBed) return;

    setActionLoading(true);
    setActionError('');
    setActionSuccess('');

    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:5000/api/rooms/lock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          bedId: selectedBed.id,
          action
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed status change');

      setActionSuccess(`Bed status marked as ${action === 'lock' ? 'maintenance' : 'vacant'}.`);
      queryClient.invalidateQueries({ queryKey: ['adminRooms'] });
      setTimeout(closeModal, 1500);
    } catch (err: any) {
      setActionError(err.message || 'Server error changing bed lock.');
    } finally {
      setActionLoading(false);
    }
  };

  const getBedStatusColor = (status: BedInfo['status']) => {
    switch (status) {
      case 'occupied': return 'bg-purple-100 text-purple-700 border-purple-200 hover:bg-purple-200';
      case 'reserved': return 'bg-yellow-100 text-yellow-700 border-yellow-200 hover:bg-yellow-200';
      case 'maintenance': return 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200 cursor-not-allowed';
      case 'pending': return 'bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200';
      default: return 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200'; // vacant
    }
  };

  // Filters to find unallocated students for dropdowns
  const unallocatedStudents = students
    ? students.filter(s => !s.room_number && s.name.toLowerCase().includes(studentSearch.toLowerCase()))
    : [];

  // Filter to find vacant beds for transfers
  const vacantBeds = rooms
    ? rooms.flatMap(r => r.beds.map(b => ({ ...b, room_number: r.room_number }))).filter(b => b.status === 'vacant')
    : [];

  if (isRoomsLoading) {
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-extrabold text-foreground">
            Room Management Matrix
          </h1>
          <p className="text-text-muted font-medium mt-1">
            Visual bed allocation control center. Allocate spaces, checkout checkouts, or edit locks.
          </p>
        </div>
        
        <button 
          onClick={() => queryClient.invalidateQueries({ queryKey: ['adminRooms'] })}
          className="px-4 py-2 border border-border bg-card text-foreground font-semibold rounded-lg hover-lift text-sm transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
        >
          <RefreshCw size={14} /> Refresh Matrix
        </button>
      </div>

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
          <span className="text-text-muted">Pending</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-3.5 h-3.5 rounded bg-yellow-100 border border-yellow-200 inline-block" />
          <span className="text-text-muted">Reserved</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-3.5 h-3.5 rounded bg-slate-100 border border-slate-200 inline-block" />
          <span className="text-text-muted">Maintenance</span>
        </div>
      </div>

      {/* Visual Room Grid Map */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {rooms && rooms.map((room) => {
          const filledCount = room.beds.filter(b => b.status === 'occupied').length;
          const isExpanded = expandedRoomNumber === room.room_number;
          
          return (
            <div 
              key={room.id} 
              className={`bg-card border border-card-border p-6 rounded-2xl shadow-sm flex flex-col justify-between transition-all duration-300 ${isExpanded ? 'col-span-1 md:col-span-2 lg:col-span-3' : 'hover-lift'}`}
            >
              <div>
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="text-2xl font-display font-extrabold text-foreground">Room {room.room_number}</h3>
                    <p className="text-xs text-text-muted font-bold capitalize mt-0.5">{room.room_type.replace('-', ' ')}</p>
                  </div>
                  <div className="text-right text-xs">
                    <span className="font-bold text-foreground">{filledCount} / {room.beds.length}</span>
                    <p className="text-text-muted font-medium">Beds Filled</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-text-muted mb-6">
                  <div className="flex items-center space-x-2">
                    <Users size={14} />
                    <span className="font-medium">Rent: ₹{room.monthly_fee}</span>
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
                    onBedSelect={(bedId, bedCode, bedStatus) => {
                      const bed = room.beds.find(b => b.id === bedId);
                      if (bed) {
                        handleBedClick(room, bed);
                      }
                    }}
                  />
                </div>
              ) : (
                /* Beds Layout */
                <div>
                  <p className="text-xs font-bold text-text-muted uppercase tracking-wider mb-2.5">Bed Layout</p>
                  <div className="flex flex-wrap gap-2.5">
                    {room.beds.map((bed) => (
                      <button
                        key={bed.id}
                        onClick={() => handleBedClick(room, bed)}
                        className={`flex-1 min-w-[45px] py-3 border text-center rounded-xl font-bold text-xs uppercase transition-all duration-200 hover:scale-105 cursor-pointer ${getBedStatusColor(bed.status)}`}
                      >
                        {bed.bed_code}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* MODAL / DRAWER CONTROLLER */}
      {activeModal && selectedRoom && selectedBed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4 animate-fade-in">
          {/* Close click backdrop */}
          <div className="fixed inset-0" onClick={closeModal} />

          <div className="bg-card border border-card-border rounded-2xl shadow-lg w-full max-w-md p-6 relative z-10 space-y-6">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center pb-2 border-b border-border">
              <div>
                <h3 className="text-xl font-display font-extrabold text-foreground">
                  Room {selectedRoom.room_number} — Bed {selectedBed.bed_code}
                </h3>
                <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mt-0.5">
                  Bed Status: {selectedBed.status.replace('_', ' ')}
                </span>
              </div>
              <button 
                onClick={closeModal}
                className="p-1 rounded-lg border border-border hover:bg-primary-light text-text-muted hover:text-foreground cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body depending on Tab option */}
            {activeModal === 'details' && (
              <div className="space-y-6">
                {selectedBed.student ? (
                  // Occupant details
                  <div className="space-y-4">
                    <div className="bg-primary-light/10 border border-primary/10 p-4 rounded-xl space-y-3">
                      <h4 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                        <UserIcon size={14} /> Occupant Profile
                      </h4>
                      <div className="text-sm">
                        <span className="text-text-muted font-medium block">Name</span>
                        <span className="font-bold text-foreground block mt-0.5">{selectedBed.student.name}</span>
                      </div>
                      <div className="text-sm">
                        <span className="text-text-muted font-medium block">Email Address</span>
                        <span className="font-bold text-foreground block mt-0.5 truncate">{selectedBed.student.email}</span>
                      </div>
                    </div>

                    {/* Occupant Actions */}
                    <div className="grid grid-cols-2 gap-3.5">
                      <button
                        onClick={() => setActiveModal('transfer')}
                        className="py-2.5 px-4 rounded-xl border border-primary text-primary hover:bg-primary-light hover:text-primary font-bold text-xs transition-all cursor-pointer flex justify-center items-center gap-1"
                      >
                        <RefreshCw size={14} /> Transfer Student
                      </button>
                      
                      <button
                        onClick={handleRelease}
                        disabled={actionLoading}
                        className="py-2.5 px-4 rounded-xl bg-danger hover:bg-red-600 text-white font-bold text-xs transition-all cursor-pointer flex justify-center items-center gap-1 disabled:opacity-50"
                      >
                        <LogOut size={14} /> Checkout / Release
                      </button>
                    </div>
                  </div>
                ) : (
                  // Vacant space details
                  <div className="space-y-4">
                    <p className="text-sm text-text-muted leading-relaxed">
                      This bed space is currently empty. You can allocate a student to this room or toggle maintenance repair locks.
                    </p>

                    <div className="grid grid-cols-2 gap-3.5">
                      <button
                        onClick={() => setActiveModal('allocate')}
                        className="py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs transition-all cursor-pointer flex justify-center items-center gap-1.5"
                      >
                        <CheckCircle size={14} /> Allocate Bed
                      </button>

                      {selectedBed.status === 'maintenance' ? (
                        <button
                          onClick={() => handleLockToggle('unlock')}
                          disabled={actionLoading}
                          className="py-2.5 px-4 rounded-xl border border-success text-success hover:bg-success-light/30 font-bold text-xs transition-all cursor-pointer flex justify-center items-center gap-1.5 disabled:opacity-50"
                        >
                          <Unlock size={14} /> Open Bed
                        </button>
                      ) : (
                        <button
                          onClick={() => handleLockToggle('lock')}
                          disabled={actionLoading}
                          className="py-2.5 px-4 rounded-xl border border-slate-400 text-slate-500 hover:bg-slate-100 font-bold text-xs transition-all cursor-pointer flex justify-center items-center gap-1.5 disabled:opacity-50"
                        >
                          <Wrench size={14} /> Lock Bed (Repair)
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Allocate Bed Form */}
            {activeModal === 'allocate' && (
              <form onSubmit={handleAllocate} className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-text-muted uppercase tracking-wider">
                    Search Student
                  </label>
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Type student name..."
                      className="w-full pl-8 pr-4 py-2 border border-border rounded-lg bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-text-muted uppercase tracking-wider">
                    Select Unallocated Student
                  </label>
                  <select
                    value={allocateStudentId}
                    onChange={(e) => setAllocateStudentId(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent"
                    required
                    disabled={actionLoading}
                  >
                    <option value="">-- Choose Student --</option>
                    {unallocatedStudents.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.email})</option>
                    ))}
                  </select>
                  {unallocatedStudents.length === 0 && (
                    <span className="text-[10px] text-text-muted italic block">
                      No unallocated students match search.
                    </span>
                  )}
                </div>

                <div className="flex space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveModal('details')}
                    className="flex-1 py-2 px-4 border border-border text-foreground font-bold rounded-lg text-xs hover:bg-slate-50 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading || !allocateStudentId}
                    className="flex-1 py-2 px-4 bg-primary hover:bg-primary-hover text-white font-bold rounded-lg text-xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    {actionLoading ? 'Allocating...' : 'Confirm Allocation'}
                  </button>
                </div>
              </form>
            )}

            {/* Transfer Student Form */}
            {activeModal === 'transfer' && selectedBed.student && (
              <form onSubmit={handleTransfer} className="space-y-4">
                <p className="text-xs text-text-muted leading-normal">
                  Transferring <span className="font-bold text-foreground">{selectedBed.student.name}</span> out of Room {selectedRoom.room_number}.
                </p>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-text-muted uppercase tracking-wider">
                    Select New Vacant Bed
                  </label>
                  <select
                    value={transferTargetBedId}
                    onChange={(e) => setTransferTargetBedId(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                    disabled={actionLoading}
                  >
                    <option value="">-- Select Vacant Bed --</option>
                    {vacantBeds.map(b => (
                      <option key={b.id} value={b.id}>Room {b.room_number} — Bed {b.bed_code}</option>
                    ))}
                  </select>
                  {vacantBeds.length === 0 && (
                    <span className="text-xs text-danger font-medium block">
                      No vacant beds currently available.
                    </span>
                  )}
                </div>

                <div className="flex space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveModal('details')}
                    className="flex-1 py-2 px-4 border border-border text-foreground font-bold rounded-lg text-xs hover:bg-slate-50 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading || !transferTargetBedId}
                    className="flex-1 py-2 px-4 bg-primary hover:bg-primary-hover text-white font-bold rounded-lg text-xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    {actionLoading ? 'Transferring...' : 'Confirm Transfer'}
                  </button>
                </div>
              </form>
            )}

            {/* Response Alerts */}
            {actionError && (
              <div className="p-3 text-xs text-danger bg-danger-light rounded-lg border border-red-200">
                ⚠️ {actionError}
              </div>
            )}

            {actionSuccess && (
              <div className="p-3 text-xs text-success bg-success-light rounded-lg border border-emerald-200">
                ✅ {actionSuccess}
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
