import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, ArrowRight, Settings } from 'lucide-react';

const RFQCreate = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    rfqName: '',
    bidStartTime: '',
    bidCloseTime: '',
    forcedCloseTime: '',
    pickupDate: '',
    triggerWindowX: 5,
    extensionDurationY: 5,
    extensionTriggerType: 'AnyBid'
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('http://localhost:5000/api/rfq', formData);
      navigate('/');
    } catch (error) {
      alert('Error creating RFQ: ' + error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  const setDemoTimes = () => {
    const formatToLocalDatetime = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    const now = new Date();
    const start = formatToLocalDatetime(new Date(now.getTime() + 1000 * 60)); // +1 min
    const close = formatToLocalDatetime(new Date(now.getTime() + 1000 * 60 * 10)); // +10 mins
    const forced = formatToLocalDatetime(new Date(now.getTime() + 1000 * 60 * 30)); // +30 mins
    const pickup = formatToLocalDatetime(new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7)); // +7 days

    setFormData(prev => ({
      ...prev,
      bidStartTime: start,
      bidCloseTime: close,
      forcedCloseTime: forced,
      pickupDate: pickup
    }));
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Create Auction</h1>
          <p className="text-slate-500 mt-1">Configure your British Auction parameters.</p>
        </div>
        <button onClick={setDemoTimes} className="text-xs text-primary-600 font-semibold hover:underline bg-primary-50 px-3 py-2 rounded-lg">
          Auto-fill Demo Times (+1m, +10m, +30m)
        </button>
      </div>

      <form onSubmit={handleSubmit} className="glass-card p-8 space-y-8">
        <div className="grid grid-cols-1 gap-6">
          {/* Section 1: Basic Info */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2 text-slate-800">
              <span className="w-6 h-6 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center text-xs">1</span>
              General Information
            </h2>
            <div>
              <label className="label-text">Auction Name</label>
              <input
                type="text" name="rfqName" required className="input-field"
                placeholder="e.g. Q3 Logistics - Route A"
                value={formData.rfqName} onChange={handleChange}
              />
            </div>
            <div>
              <label className="label-text text-primary-600">Pickup / Service Date</label>
              <input
                type="datetime-local" name="pickupDate" required className="input-field"
                value={formData.pickupDate} onChange={handleChange}
              />
            </div>
          </div>

          {/* Section 2: Timeline */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2 text-slate-800">
              <span className="w-6 h-6 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center text-xs">2</span>
              Timeline & Guards
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="label-text">Bid Start Time</label>
                <input
                  type="datetime-local" name="bidStartTime" required className="input-field text-sm"
                  value={formData.bidStartTime} onChange={handleChange}
                />
              </div>
              <div>
                <label className="label-text">Initial Close Time</label>
                <input
                  type="datetime-local" name="bidCloseTime" required className="input-field text-sm"
                  value={formData.bidCloseTime} onChange={handleChange}
                />
              </div>
              <div>
                <label className="label-text text-red-600">Forced Close Time (Capped)</label>
                <input
                  type="datetime-local" name="forcedCloseTime" required className="input-field text-sm border-red-100"
                  value={formData.forcedCloseTime} onChange={handleChange}
                />
              </div>
            </div>
          </div>

          {/* Section 3: Extension Logic */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2 text-slate-800">
              <span className="w-6 h-6 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center text-xs">3</span>
              Extension Logic
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <label className="label-text">Trigger Window (X mins)</label>
                <input
                  type="number" name="triggerWindowX" required min="1" className="input-field"
                  value={formData.triggerWindowX} onChange={handleChange}
                />
                <span className="text-[10px] text-slate-400">Minutes before close to monitor</span>
              </div>
              <div>
                <label className="label-text">Extension (Y mins)</label>
                <input
                  type="number" name="extensionDurationY" required min="1" className="input-field"
                  value={formData.extensionDurationY} onChange={handleChange}
                />
                <span className="text-[10px] text-slate-400">Duration added if triggered</span>
              </div>
              <div>
                <label className="label-text">Trigger Condition</label>
                <select name="extensionTriggerType" className="input-field" value={formData.extensionTriggerType} onChange={handleChange}>
                  <option value="AnyBid">Any Bid in Window</option>
                  <option value="AnyRankChange">Any Rank Change</option>
                  <option value="L1RankChange">L1 (Lowest) Change only</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/')} className="btn-secondary hover:cursor-pointer">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2 min-w-[140px] justify-center hover:cursor-pointer">
            {loading ? 'Creating...' : 'Launch Auction'}
            {!loading && <ArrowRight size={18} />}
          </button>
        </div>
      </form>
    </div>
  );
};

export default RFQCreate;
