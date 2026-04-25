import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useParams } from 'react-router-dom';
import { Clock, Send, Trophy, History, ShieldAlert, Timer } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const RFQDetails = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Bid Form State
  const [bidForm, setBidForm] = useState({
    supplierName: '',
    freightCharges: '',
    originCharges: '',
    destinationCharges: '',
    transitTime: '',
    validityDate: ''
  });

  // Timer for countdown refresh
  const timerRef = useRef(null);

  useEffect(() => {
    fetchData();
    // Poll for updates every 10 seconds for real-time feel
    const poll = setInterval(fetchData, 10000);

    // Countdown timer every second
    timerRef.current = setInterval(updateCountdown, 1000);

    return () => {
      clearInterval(poll);
      clearInterval(timerRef.current);
    };
  }, [id]);

  useEffect(() => {
    if (data?.rfq) updateCountdown();
  }, [data]);

  const fetchData = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/rfq/${id}`);
      setData(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching details:', error);
    }
  };

  const updateCountdown = () => {
    if (!data?.rfq) return;
    const now = new Date();
    const close = new Date(data.rfq.bidCloseTime);

    if (now > close) {
      setTimeLeft('Ended');
    } else {
      setTimeLeft(formatDistanceToNow(close, { addSuffix: true }));
    }
  };

  const handleBidSubmit = async (e) => {
    e.preventDefault();
    if (new Date() > new Date(data.rfq.bidCloseTime)) {
      alert('Auction has already ended!');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post('http://localhost:5000/api/bid', { rfqId: id, ...bidForm });
      setBidForm({
        supplierName: '',
        freightCharges: '',
        originCharges: '',
        destinationCharges: '',
        transitTime: '',
        validityDate: ''
      });
      fetchData(); // Refresh list immediately after bid
    } catch (error) {
      alert(error.response?.data?.message || 'Bid submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="animate-pulse flex justify-center py-20"><div className="h-12 w-12 border-4 border-primary-600 rounded-full border-t-transparent animate-spin"></div></div>;
  if (!data) return <div>RFQ not found</div>;

  const { rfq, bids, logs } = data;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Info */}
      <div className="glass-card p-8 bg-gradient-to-br from-primary-600 to-primary-900 text-white border-none relative overflow-hidden">
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight">{rfq.rfqName}</h1>
            <p className="mt-2 text-primary-200 font-semibold flex items-center gap-2">
              <Clock size={16} /> Pickup: {new Date(rfq.pickupDate).toLocaleDateString()} {new Date(rfq.pickupDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
            <div className="flex flex-wrap gap-4 mt-6 opacity-90 text-sm">
              <span className="flex items-center gap-1 font-medium bg-white/10 px-3 py-1 rounded-full border border-white/20">
                <ShieldAlert size={16} /> Forced Close: {new Date(rfq.forcedCloseTime).toLocaleTimeString()}
              </span>
              <span className="flex items-center gap-1 font-medium bg-white/10 px-3 py-1 rounded-full border border-white/20">
                <Timer size={16} /> Trigger Window: {rfq.triggerWindowX}m
              </span>
              <span className="flex items-center gap-1 font-medium bg-white/10 px-3 py-1 rounded-full border border-white/20">
                {rfq.extensionTriggerType}
              </span>
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-xl border border-white/20 p-6 rounded-2xl text-center md:ml-auto md:w-64">
            <p className="text-xs uppercase tracking-widest font-bold opacity-70 mb-1">Time Remaining</p>
            <p className="text-3xl font-black">{timeLeft}</p>
            <p className="text-[10px] mt-2 opacity-60">Closes at {new Date(rfq.bidCloseTime).toLocaleTimeString()}</p>
          </div>
        </div>

        {/* Abstract design elements */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 bg-primary-400/20 rounded-full blur-3xl"></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Left Column: Bid Submission & Logs */}
        <div className="lg:col-span-4 space-y-8">

          {/* Bid Form */}
          <div className="glass-card p-6 border-slate-200">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Send size={20} className="text-primary-600" />
              Submit Quote
            </h3>
            <form onSubmit={handleBidSubmit} className="space-y-4">
              <div>
                <label className="label-text">Supplier Name</label>
                <input
                  required className="input-field" value={bidForm.supplierName}
                  onChange={e => setBidForm({ ...bidForm, supplierName: e.target.value })}
                  disabled={rfq.status !== 'Active' || submitting}
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label-text">Freight</label>
                  <input
                    type="number" min="0" required className="input-field px-2" value={bidForm.freightCharges}
                    onChange={e => setBidForm({ ...bidForm, freightCharges: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Origin</label>
                  <input
                    type="number" min="0" required className="input-field px-2" value={bidForm.originCharges}
                    onChange={e => setBidForm({ ...bidForm, originCharges: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Dest.</label>
                  <input
                    type="number" min="0" required className="input-field px-2" value={bidForm.destinationCharges}
                    onChange={e => setBidForm({ ...bidForm, destinationCharges: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="label-text">Transit Time</label>
                <input
                  required className="input-field" value={bidForm.transitTime}
                  placeholder="e.g. 3-5 Days"
                  onChange={e => setBidForm({ ...bidForm, transitTime: e.target.value })}
                  disabled={rfq.status !== 'Active' || submitting}
                />
              </div>
              <div>
                <label className="label-text">Quote Validity</label>
                <input
                  type="date" required className="input-field" value={bidForm.validityDate}
                  onChange={e => setBidForm({ ...bidForm, validityDate: e.target.value })}
                  disabled={rfq.status !== 'Active' || submitting}
                />
              </div>
              <button
                type="submit"
                disabled={rfq.status !== 'Active' || submitting}
                className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg ${rfq.status === 'Active'
                  ? 'bg-primary-600 text-white hover:bg-primary-700 active:scale-95'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
              >
                {submitting ? 'Submitting...' : rfq.status === 'Active' ? 'Submit Bid' : 'Auction Closed'}
              </button>
            </form>
          </div>

          {/* Activity Logs */}
          <div className="glass-card p-6">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <History size={18} className="text-slate-500" />
              Recent Activity
            </h3>
            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {logs.length === 0 ? (
                <p className="text-slate-400 text-sm">No activity yet</p>
              ) : (
                logs.map((log, i) => (
                  <div key={i} className="border-l-2 border-slate-100 pl-4 py-1 relative">
                    <div className="absolute w-2 h-2 bg-slate-200 rounded-full -left-[5px] top-2"></div>
                    <p className={`text-sm font-bold ${log.action === 'Time Extended' ? 'text-primary-600' : 'text-slate-700'}`}>
                      {log.action}
                    </p>
                    <p className="text-xs text-slate-500">{log.details}</p>
                    <p className="text-[10px] text-slate-300 mt-1">{new Date(log.timestamp).toLocaleTimeString()}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Leaderboard */}
        <div className="lg:col-span-8 space-y-6">
          <div className="glass-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <Trophy size={22} className="text-amber-400" />
                Live Leaderboard
              </h3>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-widest bg-white px-3 py-1 rounded-full border border-slate-200">
                Sorted by Rank (Lowest First)
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="table-header w-16">Rank</th>
                    <th className="table-header">Supplier</th>
                    <th className="table-header">Amount</th>
                    <th className="table-header">Transit</th>
                    <th className="table-header">Time Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {bids.length === 0 ? timeLeft == "Ended" ? (<tr>
                    <td colSpan="5" className="px-6 py-20 text-center text-slate-400">
                      Auction Has Ended
                    </td>
                  </tr>) : (
                    <tr>
                      <td colSpan="5" className="px-6 py-20 text-center text-slate-400">
                        Awaiting first bid...
                      </td>
                    </tr>
                  ) : (
                    bids.map((bid, index) => (
                      <tr key={bid._id} className={`group ${index === 0 ? 'bg-amber-50/30 hover:bg-amber-50/50' : 'hover:bg-slate-50/50'} transition-colors`}>
                        <td className="table-cell font-black text-lg text-slate-300">
                          {index === 0 ? <span className="text-amber-500">L1</span> : `L${index + 1}`}
                        </td>
                        <td className="table-cell">
                          <span className={`font-semibold ${index === 0 ? 'text-slate-900 font-bold' : 'text-slate-700'}`}>
                            {bid.supplierName}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-1 space-x-2">
                            <span>F: ${bid.freightCharges}</span>
                            <span>O: ${bid.originCharges}</span>
                            <span>D: ${bid.destinationCharges}</span>
                          </div>
                        </td>
                        <td className="table-cell">
                          <div className="text-lg font-mono font-bold text-primary-700">
                            ${bid.totalAmount.toLocaleString()}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Valid until: {new Date(bid.validityDate).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="table-cell text-slate-500 italic">
                          {bid.transitTime}
                        </td>
                        <td className="table-cell text-xs text-slate-400">
                          {new Date(bid.timestamp).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default RFQDetails;
