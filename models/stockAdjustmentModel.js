const mongoose = require('mongoose');

const stockAdjustmentSchema = new mongoose.Schema(
  {
    product: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['Increase', 'Decrease'],
      required: true,
    },
    qty: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      default: 'Stock count',
    },
    date: {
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
  { timestamps: true }
);

module.exports = mongoose.model('StockAdjustment', stockAdjustmentSchema);