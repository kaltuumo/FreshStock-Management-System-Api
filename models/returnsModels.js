const mongoose = require('mongoose');

const returnSchema = new mongoose.Schema(
  {
    returnNo: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },

    type: {
      type: String,
      enum: ['Customer', 'Supplier'],
      required: true,
      default: 'Customer',
    },

    product: {
      type: String,
      required: true,
      trim: true,
    },

    qty: {
      type: Number,
      required: true,
      min: 1,
    },

    // Lacagta laga jarayo Total Sales marka Return la Approve gareeyo
    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    date: {
      type: String,
      trim: true,
      default: '',
    },

    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Cancelled'],
      default: 'Pending',
    },

    reason: {
      type: String,
      trim: true,
      default: '',
    },

    note: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Return', returnSchema);