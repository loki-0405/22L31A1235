const mongoose = require('mongoose');

const clickSchema = new mongoose.Schema({
  timestamp: {
    type: Date,
    default: Date.now
  },
  userAgent: String,
  ip: String,
  referer: String
}, { _id: true });

const urlSchema = new mongoose.Schema({
  originalUrl: {
    type: String,
    required: true,
    trim: true
  },
  shortCode: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  shortLink: {
    type: String,
    required: true
  },
  expiryDate: {
    type: Date,
    required: true,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  clickCount: {
    type: Number,
    default: 0
  },
  clicks: [clickSchema],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for efficient queries
urlSchema.index({ shortCode: 1, isActive: 1 });
urlSchema.index({ expiryDate: 1 });

// Virtual for checking if URL is expired
urlSchema.virtual('isExpired').get(function() {
  return new Date() > this.expiryDate;
});

// Method to increment click count
urlSchema.methods.addClick = function(clickData) {
  this.clickCount += 1;
  this.clicks.push({
    timestamp: new Date(),
    userAgent: clickData.userAgent || '',
    ip: clickData.ip || '',
    referer: clickData.referer || ''
  });
  return this.save();
};

// Static method to clean expired URLs
urlSchema.statics.cleanExpired = function() {
  return this.updateMany(
    { expiryDate: { $lt: new Date() } },
    { isActive: false }
  );
};

module.exports = mongoose.model('Url', urlSchema);
