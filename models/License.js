const mongoose = require('mongoose');

const licenseSchema = new mongoose.Schema({
  licenseNumber: {
    type: String,
    required: true,
    unique: true
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: ['business', 'professional', 'trade', 'financial', 'other']
  },
  category: String,
  jurisdiction: {
    country: String,
    state: String,
    city: String
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'active', 'expired', 'revoked', 'suspended'],
    default: 'pending'
  },
  applicationDate: {
    type: Date,
    default: Date.now
  },
  issueDate: Date,
  expiryDate: Date,
  renewalDate: Date,
  fees: {
    application: Number,
    issuance: Number,
    renewal: Number,
    currency: {
      type: String,
      default: 'USD'
    }
  },
  documents: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document'
  }],
  requirements: [{
    description: String,
    completed: {
      type: Boolean,
      default: false
    },
    completedAt: Date
  }],
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  notes: {
    type: String,
    maxlength: 2000
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

licenseSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

licenseSchema.index({ licenseNumber: 1 });
licenseSchema.index({ client: 1 });
licenseSchema.index({ status: 1 });
licenseSchema.index({ type: 1 });
licenseSchema.index({ expiryDate: 1 });
licenseSchema.index({ createdAt: -1 });

module.exports = mongoose.model('License', licenseSchema);
