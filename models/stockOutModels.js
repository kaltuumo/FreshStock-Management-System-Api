
const mongoose = require('mongoose');

const stockOutSchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: true,
      trim: true,
    },

    itemCode: {
      type: String,
      required: true,
      trim: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.01,
    },

    unit: {
      type: String,
      default: 'pcs',
      trim: true,
    },

    reason: {
      type: String,
      enum: ['Sale', 'Damage', 'Expired', 'Return', 'Other'],
      default: 'Other',
      trim: true,
    },

    status: {
      type: String,
      enum: ['Pending', 'Done'],
      default: 'Pending',
      trim: true,
    },

    note: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('StockOut', stockOutSchema);
