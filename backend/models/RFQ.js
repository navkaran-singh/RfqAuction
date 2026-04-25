const mongoose = require('mongoose');

const rfqSchema = new mongoose.Schema({
  rfqName: { type: String, required: true },
  bidStartTime: { type: Date, required: true },
  bidCloseTime: { type: Date, required: true },
  forcedCloseTime: { type: Date, required: true },
  pickupDate: { type: Date, required: true },
  status: { 
    type: String, 
    enum: ['Active', 'Closed', 'Force Closed'], 
    default: 'Active' 
  },
  triggerWindowX: { type: Number, required: true }, // Minutes before close time to monitor
  extensionDurationY: { type: Number, required: true }, // Minutes to extend if triggered
  extensionTriggerType: { 
    type: String, 
    enum: ['AnyBid', 'AnyRankChange', 'L1RankChange'], 
    required: true 
  }
}, { timestamps: true });

module.exports = mongoose.model('RFQ', rfqSchema);
