import mongoose from 'mongoose';

export const STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'];

const statusChangeSchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: { type: String, required: true, trim: true, maxlength: 100 },
    role: { type: String, required: true, trim: true, maxlength: 100 },
    status: { type: String, enum: STATUSES, default: 'applied' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    jobUrl: { type: String, trim: true, default: '' },
    salary: { type: String, trim: true, maxlength: 50, default: '' },
    appliedDate: { type: Date },
    followUpDate: { type: Date },
    notes: { type: String, maxlength: 2000, default: '' },
    // Audit trail of every status the application moved through.
    statusHistory: { type: [statusChangeSchema], default: [] },
  },
  { timestamps: true },
);

// Most list queries filter by user + status and sort by date.
applicationSchema.index({ user: 1, status: 1, updatedAt: -1 });

// Record the initial status and every subsequent status change.
applicationSchema.pre('save', function trackStatus() {
  if (this.isNew || this.isModified('status')) {
    this.statusHistory.push({ status: this.status, changedAt: new Date() });
  }
});

applicationSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Application', applicationSchema);
