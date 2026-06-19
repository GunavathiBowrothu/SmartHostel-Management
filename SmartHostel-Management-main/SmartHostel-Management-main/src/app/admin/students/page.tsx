"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  Users, 
  Search, 
  Bed, 
  CreditCard, 
  Clock, 
  CheckCircle, 
  XCircle,
  Mail,
  Calendar,
  X,
  User as UserIcon,
  Phone,
  ShieldAlert
} from "lucide-react";

interface Student {
  id: number;
  name: string;
  email: string;
  created_at: string;
  bed_code: string | null;
  room_number: string | null;
  room_type: string | null;
  fee_status: 'pending' | 'completed' | 'rejected' | null;
  phone?: string;
  emergency_contact?: string;
}

export default function AdminStudentsPage() {
  const [adminUser, setAdminUser] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [studentDetails, setStudentDetails] = useState<any | null>(null);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setAdminUser(JSON.parse(storedUser));
    }
  }, []);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch student directory query
  const fetchStudents = async (): Promise<Student[]> => {
    const token = localStorage.getItem('token');
    let url = 'http://localhost:5000/api/admin/students';
    if (debouncedSearch) {
      url += `?search=${debouncedSearch}`;
    }
    const res = await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch students list');
    return res.json();
  };

  const { data: students, isLoading } = useQuery<Student[]>({
    queryKey: ['adminStudentsRegistry', debouncedSearch],
    queryFn: fetchStudents,
    enabled: !!adminUser
  });

  const getFeeBadge = (status: Student['fee_status']) => {
    switch (status) {
      case 'completed':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-success-light text-success border border-emerald-200 uppercase tracking-wider">Paid</span>;
      case 'rejected':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-danger-light text-danger border border-red-200 uppercase tracking-wider">Rejected</span>;
      case 'pending':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-warning-light text-warning border border-amber-200 uppercase tracking-wider animate-pulse-subtle">Pending</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-400 border border-slate-200 uppercase tracking-wider">Unpaid</span>;
    }
  };

  const inspectStudent = async (student: Student) => {
    setSelectedStudent(student);
    setIsDetailsLoading(true);
    const token = localStorage.getItem('token');
    
    // We can run a quick fetch to grab extra student profile parameters if needed, or simply render
    // the details. Let's write a mock delay to look nice and set it up.
    setTimeout(() => {
      setIsDetailsLoading(false);
    }, 200);
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-border/40 rounded-xl w-1/3 mb-4" />
        <div className="h-6 bg-border/40 rounded-xl w-1/4 mb-8" />
        <div className="h-12 bg-border/40 rounded-xl mb-6" />
        <div className="h-64 bg-border/40 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-extrabold text-foreground">
          Students Registry
        </h1>
        <p className="text-text-muted font-medium mt-1">
          Search, filter, and inspect registered residents. View active bed spaces and fee histories.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm flex items-center max-w-md">
        <div className="relative w-full">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student name or email..."
            className="w-full pl-9 pr-4 py-2 border border-border rounded-xl bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          />
        </div>
      </div>

      {/* Students Directory Table */}
      <div className="bg-card border border-card-border rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-xs font-bold text-text-muted uppercase tracking-wider bg-glass">
                <th className="p-4 pl-6">Student Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Room Assignment</th>
                <th className="p-4">Fee Clearance</th>
                <th className="p-4">Date Joined</th>
                <th className="p-4 text-right pr-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {students && students.length > 0 ? (
                students.map((student) => (
                  <tr key={student.id} className="hover:bg-primary-light/5 transition-colors">
                    <td className="p-4 pl-6 font-bold text-foreground">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-7 h-7 rounded-full bg-primary-light text-primary flex items-center justify-center font-bold text-xs">
                          {student.name.charAt(0).toUpperCase()}
                        </div>
                        <span>{student.name}</span>
                      </div>
                    </td>
                    <td className="p-4 text-text-muted">{student.email}</td>
                    <td className="p-4 font-semibold text-foreground">
                      {student.room_number ? (
                        <span className="flex items-center gap-1.5 text-primary">
                          <Bed size={14} /> Room {student.room_number} ({student.bed_code})
                        </span>
                      ) : (
                        <span className="text-text-muted font-normal italic">Unallocated</span>
                      )}
                    </td>
                    <td className="p-4">{getFeeBadge(student.fee_status)}</td>
                    <td className="p-4 text-text-muted font-medium">
                      {new Date(student.created_at).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-right pr-6">
                      <button 
                        onClick={() => inspectStudent(student)}
                        className="text-xs font-bold text-primary hover:text-primary-hover hover:underline cursor-pointer"
                      >
                        View Profile
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-text-muted font-medium">
                    No student accounts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* INSPECT MODAL */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4 animate-fade-in">
          <div className="fixed inset-0" onClick={() => setSelectedStudent(null)} />

          <div className="bg-card border border-card-border rounded-2xl shadow-lg w-full max-w-md p-6 relative z-10 space-y-6">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center pb-2 border-b border-border">
              <h3 className="text-xl font-display font-extrabold text-foreground">Resident Details</h3>
              <button 
                onClick={() => setSelectedStudent(null)}
                className="p-1 rounded-lg border border-border hover:bg-primary-light text-text-muted hover:text-foreground cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            {isDetailsLoading ? (
              <div className="py-8 text-center text-sm text-text-muted">Loading profile...</div>
            ) : (
              <div className="space-y-5 text-sm">
                
                <div className="flex items-center space-x-3.5 pb-4 border-b border-border">
                  <div className="w-12 h-12 rounded-full bg-primary-light text-primary flex items-center justify-center font-extrabold text-lg shadow-sm">
                    {selectedStudent.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground text-base leading-snug">{selectedStudent.name}</h4>
                    <span className="text-xs text-text-muted">{selectedStudent.email}</span>
                  </div>
                </div>

                <div className="space-y-3.5">
                  <div className="flex justify-between">
                    <span className="text-text-muted font-medium">Registration Date</span>
                    <span className="font-semibold text-foreground">{new Date(selectedStudent.created_at).toLocaleDateString()}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-text-muted font-medium">Active Room Allocation</span>
                    <span className="font-bold text-foreground">
                      {selectedStudent.room_number 
                        ? `Room ${selectedStudent.room_number} (Bed ${selectedStudent.bed_code})` 
                        : 'None'}
                    </span>
                  </div>

                  {selectedStudent.room_type && (
                    <div className="flex justify-between">
                      <span className="text-text-muted font-medium">Room Type Preference</span>
                      <span className="font-semibold text-foreground capitalize">{selectedStudent.room_type.replace('-', ' ')}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <span className="text-text-muted font-medium">Fee Clearance</span>
                    <span>{getFeeBadge(selectedStudent.fee_status)}</span>
                  </div>
                </div>

                <div className="pt-2 text-right">
                  <button 
                    onClick={() => setSelectedStudent(null)}
                    className="px-4 py-2 border border-border bg-card hover:bg-slate-50 text-foreground font-semibold rounded-xl text-xs cursor-pointer"
                  >
                    Close
                  </button>
                </div>

              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
