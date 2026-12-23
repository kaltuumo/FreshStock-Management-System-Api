const mongoose = require('mongoose');

const stockInSchema = new mongoose.Schema({
    itemName: { type: String, required: true },
    itemCode: { type: String, required: true },
    category: { type: String, required: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
    totalCost: { type: Number, default: 0 },
    unit: { type: String, default: 'pcs' },
    expiryDate: { type: Date, default: null },
    note: { type: String, default: '' },
    status: { type: String, enum: ['Completed', 'Pending'], default: 'Completed' }
}, { timestamps: true });

stockInSchema.pre('save', function (next) {
    this.totalCost = (this.quantity || 0) * (this.unitPrice || 0);
    next();
});

module.exports = mongoose.model('StockIn', stockInSchema);
