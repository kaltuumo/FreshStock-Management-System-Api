const mongoose = require('mongoose');

const stockOutSchema = new mongoose.Schema({
    itemName: { type: String, required: true },
    itemCode: { type: String, required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
    totalAmount: { type: Number, default: 0 },
    amountPaid: { type: Number, default: 0 },
    remaining: { type: Number, default: 0 },
    unit: { type: String, default: 'pcs' },
    paymentStatus: { type: String, enum: ['Paid', 'Pending', 'Partial'], default: 'Paid' },
    note: { type: String, default: '' }
}, { timestamps: true });

stockOutSchema.pre('save', function (next) {
    this.totalAmount = (this.quantity || 0) * (this.unitPrice || 0);
    this.remaining = Math.max(0, this.totalAmount - (this.amountPaid || 0));
    this.paymentStatus = this.remaining === 0 ? 'Paid' : (this.amountPaid || 0) > 0 ? 'Partial' : 'Pending';
    next();
});

module.exports = mongoose.model('StockOut', stockOutSchema);
