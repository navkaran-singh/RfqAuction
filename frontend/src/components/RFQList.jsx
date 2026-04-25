import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Clock, Tag, ChevronRight, AlertCircle, CheckCircle2, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const RFQList = () => {
  const [rfqs, setRfqs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRFQs();
  }, []);

  const fetchRFQs = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/rfqs');
      setRfqs(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching RFQs:', error);
      setLoading(false);
    }
  };

  const deleteRFQ = async (id) => {
    if (!window.confirm('Delete this auction? All associated bids and logs will be lost permanently.')) return;
    try {
      await axios.delete(`http://localhost:5000/api/rfq/${id}`);
      fetchRFQs();
    } catch (error) {
      alert('Error deleting auction');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active':
        return <span className="flex items-center gap-1 text-xs font-bold px-2 py-1 bg-green-100 text-green-700 rounded-full"><Clock size={12} /> Active</span>;
      case 'Closed':
        return <span className="flex items-center gap-1 text-xs font-bold px-2 py-1 bg-slate-100 text-slate-600 rounded-full"><CheckCircle2 size={12} /> Closed</span>;
      case 'Force Closed':
        return <span className="flex items-center gap-1 text-xs font-bold px-2 py-1 bg-red-100 text-red-700 rounded-full"><AlertCircle size={12} /> Forced Close</span>;
      default:
        return status;
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">RFQ Dashboard</h1>
          <p className="text-slate-500 mt-1">Monitor active auctions and bid status in real-time.</p>
        </div>
        <Link to="/create" className="btn-primary flex items-center gap-2">
          New Auction
        </Link>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="table-header">RFQ Name</th>
                <th className="table-header">Status</th>
                <th className="table-header">Current L1</th>
                <th className="table-header">Closing In</th>
                <th className="table-header">Trigger Type</th>
                <th className="table-header"></th>
              </tr>
            </thead>
            <tbody>
              {rfqs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-slate-500">
                    No auctions found. Create one to get started.
                  </td>
                </tr>
              ) : (
                rfqs.map((rfq) => (
                  <tr key={rfq._id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="table-cell">
                      <div className="font-semibold text-slate-900">{rfq.rfqName}</div>
                      <div className="text-xs text-slate-400">Created {new Date(rfq.createdAt).toLocaleDateString()}</div>
                    </td>
                    <td className="table-cell">
                      {getStatusBadge(rfq.status)}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1 text-primary-600 font-bold">
                        <Tag size={14} />
                        {typeof rfq.lowestBid === 'number' ? `$${rfq.lowestBid.toLocaleString()}` : rfq.lowestBid}
                      </div>
                    </td>
                    <td className="table-cell font-medium text-slate-600">
                      {new Date() > new Date(rfq.bidCloseTime) ? 'Ended' : formatDistanceToNow(new Date(rfq.bidCloseTime), { addSuffix: true })}
                    </td>
                    <td className="table-cell">
                      <span className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-500">{rfq.extensionTriggerType}</span>
                    </td>
                    <td className="table-cell text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button 
                          onClick={() => deleteRFQ(rfq._id)}
                          className="text-slate-300 hover:text-red-500 transition-colors p-1"
                          title="Delete Auction"
                        >
                          <Trash2 size={16} />
                        </button>
                        <Link to={`/rfq/${rfq._id}`} className="text-primary-600 hover:text-primary-700 font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                          Details <ChevronRight size={16} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RFQList;
