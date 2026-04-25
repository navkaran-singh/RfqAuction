const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const RFQ = require('./models/RFQ');
const Bid = require('./models/Bid');
const ActivityLog = require('./models/ActivityLog');

// get leaderboard current
async function getLeaderboard(rfqId) {
  const leaderBoardData = await Bid.aggregate([
    { $match: { rfqId: new mongoose.Types.ObjectId(rfqId) } },
    // sorting bids to find the best 1
    { $sort: { totalAmount: 1, timestamp: 1 } },
    // group by supplier to find best bid by the supplier
    {
      $group: {
        _id: "$supplierName",
        bestAmount: { $first: "$totalAmount" },
        bestTimestamp: { $first: "$timestamp" }
      }
    },
    // Final sort to find the actual rank among suppliers
    { $sort: { bestAmount: 1, bestTimestamp: 1 } }
  ]);

  return leaderBoardData.map(entry => entry._id);
}

const app = express();
app.use(cors());
app.use(express.json());

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/rfq-auction';
mongoose.connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// 1. To create a brand new auction rfq
app.post('/api/rfq', async (req, res) => {
  try {
    const { rfqName, bidStartTime, bidCloseTime, forcedCloseTime, pickupDate, triggerWindowX, extensionDurationY, extensionTriggerType } = req.body;
    const currentTime = new Date();

    const start = new Date(bidStartTime);
    const close = new Date(bidCloseTime);
    const forced = new Date(forcedCloseTime);
    const pickup = new Date(pickupDate);

    // if duplicate name exists, the buyer is notified of it
    const existing = await RFQ.findOne({ rfqName });
    if (existing) {
      return res.status(400).json({ message: 'An auction with this name already exists' });
    }

    // dates must be in the future 
    if (start < currentTime) {
      return res.status(400).json({ message: 'Start time cannot be in the past' });
    }

    // logical sequence (start < close < forced)
    if (close <= start) {
      return res.status(400).json({ message: 'Close time must be after start time' });
    }
    if (forced <= close) {
      return res.status(400).json({ message: 'Forced close time must be after initial close time' });
    }

    if (triggerWindowX <= 0 || extensionDurationY <= 0) {
      return res.status(400).json({ message: 'Trigger window and extension duration must be greater than zero' });
    }

    const rfq = new RFQ({
      rfqName,
      bidStartTime: start,
      bidCloseTime: close,
      forcedCloseTime: forced,
      pickupDate: pickup,
      status: 'Active',
      triggerWindowX,
      extensionDurationY,
      extensionTriggerType
    });

    await rfq.save();
    res.status(201).json(rfq);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// listing all auctions on the dashboard
app.get('/api/rfqs', async (req, res) => {
  try {
    const rfqs = await RFQ.find().sort({ createdAt: -1 });

    const rfqsWithL1 = await Promise.all(rfqs.map(async (rfq) => {
      // If time passed, close the auction
      const now = new Date();
      if (rfq.status === 'Active' && now > rfq.bidCloseTime) {
        rfq.status = 'Closed';
        await rfq.save();
      }

      // Sorting by amount, then time for tiebreaker
      const lowestBid = await Bid.findOne({ rfqId: rfq._id }).sort({ totalAmount: 1, timestamp: 1 });
      return {
        ...rfq.toObject(),
        lowestBid: lowestBid ? lowestBid.totalAmount : 'No bids'
      };
    }));

    res.json(rfqsWithL1);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// get single rfq details + bids + logs
app.get('/api/rfq/:id', async (req, res) => {
  try {
    const rfq = await RFQ.findById(req.params.id);
    if (!rfq) return res.status(404).json({ message: 'RFQ not found' });

    // Aagain, if time passed close auction
    const now = new Date();
    if (rfq.status === 'Active' && now > rfq.bidCloseTime) {
      rfq.status = 'Closed';
      await rfq.save();
    }

    // same sorting
    const bids = await Bid.find({ rfqId: rfq._id }).sort({ totalAmount: 1, timestamp: 1 });
    const logs = await ActivityLog.find({ rfqId: rfq._id }).sort({ timestamp: -1 });

    res.json({ rfq, bids, logs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Submitting a bid core logic
app.post('/api/bid', async (req, res) => {
  try {
    const { rfqId, supplierName, freightCharges, originCharges, destinationCharges, transitTime, validityDate } = req.body;

    // Total amount by sum 3 charges
    const totalAmount = Number(freightCharges) + Number(originCharges) + Number(destinationCharges);
    const currentTime = new Date();
    const validity = new Date(validityDate);

    // Quote validity must be in future
    if (validity < currentTime) {
      return res.status(400).json({ message: 'Quote validity date must be in the future' });
    }

    // Only positive values taken
    if (freightCharges < 0 || originCharges < 0 || destinationCharges < 0) {
      return res.status(400).json({ message: 'Charges cannot be negative' });
    }

    // If rfq has expired, notify that to the bidder
    const rfq = await RFQ.findById(rfqId);
    if (!rfq) return res.status(404).json({ message: 'RFQ not found' });

    if (rfq.status !== 'Active') {
      return res.status(400).json({ message: 'This RFQ is not active' });
    }

    if (currentTime > rfq.bidCloseTime) {
      // Automatic close when time has passed
      rfq.status = 'Closed';
      await rfq.save();
      return res.status(400).json({ message: 'Bidding period has ended' });
    }

    // state comparison

    // Snapshot the OLD leaderboard before saving the new bid
    const oldLeaderboard = await getLeaderboard(rfqId);

    // SAVE the new bid (required for any trigger type)
    const newBid = new Bid({
      rfqId,
      supplierName,
      freightCharges,
      originCharges,
      destinationCharges,
      totalAmount,
      transitTime,
      validityDate: validity,
      timestamp: currentTime
    });
    await newBid.save();

    // Log the details
    await new ActivityLog({
      rfqId,
      action: 'Bid Received',
      details: `Bid of $${totalAmount} from ${supplierName}`,
      timestamp: currentTime
    }).save();

    // Calculate if extension in time is triggered
    const triggerWindowStart = new Date(rfq.bidCloseTime.getTime() - (rfq.triggerWindowX * 60000));
    let shouldExtend = false;
    let reason = '';

    // Check if we are inside the window
    if (currentTime >= triggerWindowStart) {

      if (rfq.extensionTriggerType === 'AnyBid') {
        shouldExtend = true;
        reason = 'AnyBid trigger';
      }
      else {
        // For rank changes, compare old and new state
        const newLeaderboard = await getLeaderboard(rfqId);

        if (rfq.extensionTriggerType === 'L1RankChange') {
          if (oldLeaderboard.length === 0 || oldLeaderboard[0] !== newLeaderboard[0]) {
            shouldExtend = true;
            reason = 'L1 Rank Change';
          }
        }
        else if (rfq.extensionTriggerType === 'AnyRankChange') {
          if (oldLeaderboard.length !== newLeaderboard.length) {
            shouldExtend = true;
            reason = 'New Rank (New Supplier)';
          } else {
            for (let i = 0; i < oldLeaderboard.length; i++) {
              if (oldLeaderboard[i] !== newLeaderboard[i]) {
                shouldExtend = true;
                reason = 'Rank Change';
                break;
              }
            }
          }
        }
      }
    }

    // Apply time extension if needed
    if (shouldExtend) {
      let newCloseTime = new Date(rfq.bidCloseTime.getTime() + (rfq.extensionDurationY * 60000));
      if (newCloseTime > rfq.forcedCloseTime) {
        newCloseTime = rfq.forcedCloseTime;
      }

      if (newCloseTime > rfq.bidCloseTime) {
        rfq.bidCloseTime = newCloseTime;
        await rfq.save();

        await new ActivityLog({
          rfqId,
          action: 'Time Extended',
          details: `Extended by ${rfq.extensionDurationY} mins due to ${reason}. New close: ${newCloseTime.toLocaleTimeString()}`,
          timestamp: new Date()
        }).save();
      }
    }

    res.status(201).json({ bid: newBid, rfqUpdated: shouldExtend });
  } catch (error) {
    console.error('Bid Submission Error:', error);
    res.status(400).json({ message: error.message });
  }
});

// Delete rfq auction
app.delete('/api/rfq/:id', async (req, res) => {
  try {
    const rfqId = req.params.id;

    // Delete associated data of the bids and logs of the particular auction
    await Bid.deleteMany({ rfqId });
    await ActivityLog.deleteMany({ rfqId });

    // Now delete the RFQ itself
    const rfq = await RFQ.findByIdAndDelete(rfqId);

    if (!rfq) return res.status(404).json({ message: 'RFQ not found' });

    res.json({ message: 'Auction and all associated data deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
