const mongoose = require('mongoose');

const stockOutSchema = new mongoose.Schema(
  {
    itemName: { type: String, required: true, trim: true },
    itemCode: { type: String, required: true, trim: true },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    quantity: { type: Number, required: true, min: 0 },
    unitPrice: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, default: 0, min: 0 },
    amountPaid: { type: Number, default: 0, min: 0 },
    remaining: { type: Number, default: 0, min: 0 },
    unit: { type: String, default: 'pcs', trim: true },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Pending', 'Partial'],
      default: 'Paid',
    },
    note: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

stockOutSchema.pre('save', function (next) {
  const required = Math.max(
    0,
    Number(((Number(this.quantity) || 0) * (Number(this.unitPrice) || 0)).toFixed(2))
  );
  this.totalAmount = required;

  let paid = Number(this.amountPaid || 0);
  if (this.paymentStatus === 'Paid' && paid === 0 && required > 0) {
    paid = required;
  }
  paid = Math.max(0, Math.min(required, Number(paid.toFixed(2))));

  this.amountPaid = paid;
  this.remaining = Math.max(0, Number((required - paid).toFixed(2)));
  this.paymentStatus =
    this.remaining === 0 ? 'Paid' : this.amountPaid > 0 ? 'Partial' : 'Pending';

  next();
});

module.exports = mongoose.model('StockOut', stockOutSchema);