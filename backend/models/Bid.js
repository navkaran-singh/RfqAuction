const mongoose = require('mongoose');

const bidSchema = new mongoose.Schema({
  rfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQ', required: true },
  supplierName: { type: String, required: true },
  freightCharges: { type: Number, required: true },
  originCharges: { type: Number, required: true },
  destinationCharges: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  transitTime: { type: String, required: true },
  validityDate: { type: Date, required: true },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Bid', bidSchema);
