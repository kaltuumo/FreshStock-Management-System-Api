const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema(
  {
    invoice: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customer: {
      type: String,
      required: true,
      trim: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    quantity: {
      type: Number,
      min: 0,
      default: 0,
    },
    unitPrice: {
      type: Number,
      min: 0,
      default: 0,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    amountPaid: {
      type: Number,
      min: 0,
      default: 0,
    },
    remaining: {
      type: Number,
      min: 0,
      default: 0,
    },
    method: {
      type: String,
      enum: ['Cash', 'Mobile', 'Card'],
      default: 'Cash',
    },
    items: {
      type: String,
      required: true,
      trim: true,
      default: 'Avocado Stock',
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Paid', 'Partial', 'Pending', 'Cancelled'],
      default: 'Paid',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Sale', saleSchema);