const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  rfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQ', required: true },
  action: { type: String, required: true }, // e.g., "Bid Received", "Time Extended"
  details: { type: String, required: true }, // e.g., "Extended by 5 mins due to L1 change"
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ActivityLog', activityLogSchema);
