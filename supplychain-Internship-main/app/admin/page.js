"use client"
import Link from "next/link"
import { useState, useEffect, useMemo } from "react"
import Navbar from "../../components/Navbar/page"
import Footer from "../../components/Footer/page"
import {
  CheckCircle, XCircle, Clock, Eye, Search, Download, Mail, Phone, MapPin, Calendar, User, Building, Leaf, FileText, AlertTriangle, CheckCheck, X, Filter,
} from "lucide-react"
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'next/navigation';

export default function AdminPage() {
  const [registrations, setRegistrations] = useState([]);
  const [selectedRegistration, setSelectedRegistration] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [isDeclineDialogOpen, setIsDeclineDialogOpen] = useState(false);
  const [selectedForDecline, setSelectedForDecline] = useState(null);
  const { user, logout, loading: authLoading } = useAuth();
  const router = useRouter();

  const fetchFarms = async () => {
    try {
      // THIS IS THE FIX: Disable caching for this request
      const res = await fetch('/api/register-admin', { cache: 'no-store' }); 
      
      if (res.ok) {
        const data = await res.json();
        // The API now returns a 'farms' key
        setRegistrations(data.farms || []); 
      } else {
        console.error("Failed to fetch farms");
        setRegistrations([]);
      }
    } catch (error) {
      console.error("Error fetching farms:", error);
      setRegistrations([]);
    }
  };

  useEffect(() => {
    fetchFarms();
  }, []);

  const updateStatus = async (id, status, note = "") => {
    try {
      const res = await fetch("/api/register-admin", {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, note }),
      });
      if (res.ok) {
        alert("Status updated successfully!");
        fetchFarms(); // Re-fetch data to reflect changes
      } else {
        alert("Error updating status");
      }
    } catch (error) {
      console.error("Error in updateStatus:", error);
      alert("A client-side error occurred.");
    }
  };

  const handleApprove = (id) => {
    updateStatus(id, "approved");
  }

  const handleDecline = (id, reason) => {
    if (!reason.trim()) {
      alert("Decline reason cannot be empty.");
      return;
    }
    updateStatus(id, "declined", reason);
    setDeclineReason("");
    setIsDeclineDialogOpen(false);
    setSelectedForDecline(null);
  }

  const filteredRegistrations = useMemo(() => {
    return registrations
      .filter(reg => {
        if (statusFilter === "all") return true;
        return reg.approval === statusFilter;
      })
      .filter(reg => {
        const term = searchTerm.toLowerCase();
        if (!term) return true;
        const ownerName = reg.farmerDetails?.name?.toLowerCase() || "";
        const ownerEmail = reg.farmerDetails?.email?.toLowerCase() || "";
        const farmName = reg.farmName?.toLowerCase() || "";
        const location = `${reg.address} ${reg.region} ${reg.country}`.toLowerCase();
        return ownerName.includes(term) || ownerEmail.includes(term) || farmName.includes(term) || location.includes(term);
      });
  }, [registrations, searchTerm, statusFilter]);

  const getStatusBadge = (status) => {
    const baseClasses = "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium";
    switch (status) {
      case "approved": return <span className={`${baseClasses} bg-green-100 text-green-800`}><CheckCircle className="w-3 h-3" />Approved</span>;
      case "declined": return <span className={`${baseClasses} bg-red-100 text-red-800`}><XCircle className="w-3 h-3" />Declined</span>;
      case "pending": return <span className={`${baseClasses} bg-yellow-100 text-yellow-800`}><Clock className="w-3 h-3" />Pending</span>;
      default: return <span className={`${baseClasses} bg-gray-100 text-gray-800`}>{status}</span>;
    }
  };

  const getStatusCount = (value) => registrations.filter(reg => reg.approval === value).length;

  if (authLoading) {
    return <div className="flex justify-center items-center min-h-screen"><div className="text-lg font-semibold">Loading Dashboard...</div></div>;
  }
  if (!user) {
    return <div className="flex flex-col justify-center items-center min-h-screen text-center"><p className="text-xl mb-4">You are not logged in.</p><p className="text-gray-600 mb-6">Please log in to access the Admin Dashboard.</p><Link href="/" className="bg-green-600 text-white hover:bg-green-700 rounded-full px-8 py-3 font-semibold">Home</Link></div>;
  }
  if (user.role !== "Admin") {
    return <div className="flex flex-col justify-center items-center min-h-screen text-center"><p className="text-xl mb-4">Access Denied</p><p className="text-gray-600 mb-6">Your role (<strong>{user.role}</strong>) does not have permission to access this dashboard.</p><Link href="/" className="bg-blue-600 text-white hover:bg-blue-700 rounded-full px-8 py-3 font-semibold">Go Back Home</Link></div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="w-full py-4 px-6 md:px-12 lg:px-20 bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2"><div className="bg-green-600 rounded-full p-1"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a10 10 0 1 0 10 10H12V2z" /><path d="M21 12a9 9 0 0 0-9-9v9h9z" /></svg></div><span className="font-bold text-lg">Innovest AgriChain</span></Link>
          <div className="flex items-center gap-4"><span className="hidden sm:inline text-gray-700 font-medium">Admin</span><div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center font-bold text-green-700 border-2 border-green-200">{user.name.charAt(0).toUpperCase()}</div><button onClick={logout} className="p-2 bg-red-500 text-white rounded-md hover:bg-red-600">Logout</button></div>
        </div>
      </header>                  
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-gray-600">Total Registrations</p><p className="text-3xl font-bold text-gray-900 mt-2">{registrations.length}</p></div><div className="p-3 bg-blue-100 rounded-lg"><Building className="h-6 w-6 text-blue-600" /></div></div></div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-gray-600">Pending Review</p><p className="text-3xl font-bold text-yellow-600 mt-2">{getStatusCount("pending")}</p></div><div className="p-3 bg-yellow-100 rounded-lg"><Clock className="h-6 w-6 text-yellow-600" /></div></div></div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-gray-600">Approved</p><p className="text-3xl font-bold text-green-600 mt-2">{getStatusCount("approved")}</p></div><div className="p-3 bg-green-100 rounded-lg"><CheckCircle className="h-6 w-6 text-green-600" /></div></div></div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-gray-600">Declined</p><p className="text-3xl font-bold text-red-600 mt-2">{getStatusCount("declined")}</p></div><div className="p-3 bg-red-100 rounded-lg"><XCircle className="h-6 w-6 text-red-600" /></div></div></div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Filter Registrations</h3>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1"><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" /><input type="text" placeholder="Search by farm, owner, or email..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" /></div></div>
            <div className="relative"><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="appearance-none bg-white border border-gray-300 rounded-lg px-4 py-2 pr-8 focus:ring-2 focus:ring-green-500"><option value="all">All Status</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="declined">Declined</option></select><Filter className="absolute right-2 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" /></div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200"><h3 className="text-lg font-semibold text-gray-900">Registration Applications</h3><p className="text-sm text-gray-600 mt-1">{filteredRegistrations.length} registration{filteredRegistrations.length !== 1 ? "s" : ""} found</p></div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Farm Details</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Owner</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredRegistrations.map((reg) => (
                  <tr key={reg._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm font-medium text-gray-900">{reg.farmName}</div><div className="text-sm text-gray-500">{reg.farmingType}</div></td>
                    <td className="px-6 py-4 whitespace-nowrap"><div><div className="text-sm font-medium text-gray-900">{reg.farmerDetails?.name || "N/A"}</div><div className="text-sm text-gray-500">{reg.farmerDetails?.email || "N/A"}</div></div></td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{reg.address}, {reg.region}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{new Date(reg.createdAt).toLocaleDateString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(reg.approval)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium"><div className="flex items-center gap-2">
                      <button onClick={() => { setSelectedRegistration(reg); setIsDetailModalOpen(true); }} className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-xs font-medium text-gray-700 bg-white hover:bg-gray-50"><Eye className="w-3 h-3 mr-1" />View</button>
                      {reg.approval === "pending" && (<><button onClick={() => handleApprove(reg._id)} className="inline-flex items-center px-3 py-1.5 border border-transparent rounded-md text-xs font-medium text-white bg-green-600 hover:bg-green-700"><CheckCheck className="w-3 h-3 mr-1" />Approve</button><button onClick={() => { setSelectedForDecline(reg); setIsDeclineDialogOpen(true); }} className="inline-flex items-center px-3 py-1.5 border border-transparent rounded-md text-xs font-medium text-white bg-red-600 hover:bg-red-700"><X className="w-3 h-3 mr-1" />Decline</button></>)}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isDetailModalOpen && selectedRegistration && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200"><div className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="p-2 bg-green-100 rounded-lg"><Leaf className="w-5 h-5 text-green-600" /></div><div><h2 className="text-xl font-semibold text-gray-900">{selectedRegistration.farmName}</h2><p className="text-sm text-gray-600">Registration details and documentation</p></div></div><button onClick={() => setIsDetailModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button></div></div>
            <div className="p-6"><div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 rounded-lg p-4"><h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2"><User className="w-4 h-4" />Owner Information</h3><div className="space-y-3">
                <div><label className="text-sm font-medium text-gray-500">Owner Name</label><p className="text-sm text-gray-900">{selectedRegistration.farmerDetails?.name || 'N/A'}</p></div>
                <div><label className="text-sm font-medium text-gray-500">Email</label><p className="text-sm text-gray-900 flex items-center gap-1"><Mail className="w-3 h-3" />{selectedRegistration.farmerDetails?.email || 'N/A'}</p></div>
                <div><label className="text-sm font-medium text-gray-500">Phone</label><p className="text-sm text-gray-900 flex items-center gap-1"><Phone className="w-3 h-3" />{selectedRegistration.farmerDetails?.Phone || 'N/A'}</p></div>
                <div><label className="text-sm font-medium text-gray-500">Digital Wallet</label><p className="text-sm text-gray-900 break-all">{selectedRegistration.walletAddress}</p></div>
              </div></div>
              <div className="bg-gray-50 rounded-lg p-4"><h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2"><Building className="w-4 h-4" />Farm Information</h3><div className="space-y-3">
                <div><label className="text-sm font-medium text-gray-500">Location</label><p className="text-sm text-gray-900 flex items-center gap-1"><MapPin className="w-3 h-3" />{selectedRegistration.address}, {selectedRegistration.region}, {selectedRegistration.country}</p></div>
                <div><label className="text-sm font-medium text-gray-500">GPS Coordinates</label><p className="text-sm text-gray-900">{selectedRegistration.coordinates || 'N/A'}</p></div>
                <div><label className="text-sm font-medium text-gray-500">Registration Date</label><p className="text-sm text-gray-900 flex items-center gap-1"><Calendar className="w-3 h-3" />{new Date(selectedRegistration.createdAt).toLocaleString()}</p></div>
                <div><label className="text-sm font-medium text-gray-500">Status</label><div className="mt-1">{getStatusBadge(selectedRegistration.approval)}</div></div>
              </div></div>
              <div className="md:col-span-2 bg-gray-50 rounded-lg p-4"><h3 className="text-lg font-semibold text-gray-900 mb-4">Submitted Documents</h3><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {selectedRegistration.certificateFiles?.length > 0 ? selectedRegistration.certificateFiles.map((doc, index) => (<div key={index} className="flex items-center gap-2 p-3 bg-white border rounded-lg"><FileText className="w-4 h-4 text-blue-600" /><span className="text-sm font-medium flex-1 truncate">{doc.split('/').pop()}</span><a href={doc} target="_blank" rel="noopener noreferrer" className="p-1 hover:bg-gray-100 rounded" title="View"><Eye className="w-4 h-4 text-gray-600" /></a><a href={doc} download className="p-1 hover:bg-gray-100 rounded" title="Download"><Download className="w-4 h-4 text-gray-600" /></a></div>)) : <p className="text-sm text-gray-500">No documents submitted.</p>}
              </div></div>
              {selectedRegistration.approval === "declined" && selectedRegistration.note && (<div className="md:col-span-2 bg-red-50 rounded-lg p-4 border border-red-200"><h3 className="text-lg font-semibold text-red-800 mb-2 flex items-center gap-2"><AlertTriangle className="w-4 h-4" />Decline Reason</h3><p className="text-sm text-red-700">{selectedRegistration.note}</p></div>)}
            </div><div className="flex justify-end gap-3 mt-6 pt-6 border-t border-gray-200">
              {selectedRegistration.approval === "pending" && (<><button onClick={() => { handleApprove(selectedRegistration._id); setIsDetailModalOpen(false); }} className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg text-sm font-medium text-white bg-green-600 hover:bg-green-700"><CheckCheck className="w-4 h-4 mr-2" />Approve</button><button onClick={() => { setSelectedForDecline(selectedRegistration); setIsDeclineDialogOpen(true); setIsDetailModalOpen(false); }} className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700"><X className="w-4 h-4 mr-2" />Decline</button></>)}
              <button onClick={() => setIsDetailModalOpen(false)} className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">Close</button>
            </div></div>
          </div>
        </div>
      )}

      {isDeclineDialogOpen && selectedForDecline && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full"><div className="px-6 py-4 border-b"><h3 className="text-lg font-semibold">Decline Registration</h3><p className="text-sm text-gray-600 mt-1">Please provide a reason for declining.</p></div><div className="p-6"><label htmlFor="decline-reason" className="block text-sm font-medium text-gray-700 mb-2">Reason for decline</label><textarea id="decline-reason" rows={4} placeholder="e.g., Incomplete documentation, invalid address..." value={declineReason} onChange={(e) => setDecline(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500" /></div><div className="px-6 py-4 border-t flex justify-end gap-3"><button onClick={() => { setIsDeclineDialogOpen(false); setDeclineReason(""); }} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">Cancel</button><button onClick={() => handleDecline(selectedForDecline._id, declineReason)} disabled={!declineReason.trim()} className="px-4 py-2 border border-transparent rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50">Decline Registration</button></div></div>
        </div>
      )}
      <Footer />
    </div>
  )
}