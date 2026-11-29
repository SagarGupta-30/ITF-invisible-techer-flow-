import mongoose from 'mongoose';

const otpRecordSchema = new mongoose.Schema({
  identifier: {
    type: String,
    required: true,
    index: true,
    trim: true
  },
  otpHash: {
    type: String,
    required: true
  },
  attempts: {
    type: Number,
    default: 0
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 0 } // MongoDB TTL index: auto-deletes when expiresAt is reached
  }
}, {
  timestamps: true
});

const OtpRecord = mongoose.model('OtpRecord', otpRecordSchema);
export default OtpRecord;
