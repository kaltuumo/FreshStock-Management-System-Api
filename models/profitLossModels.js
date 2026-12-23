const mongoose = require('mongoose');

const profitLossSchema = new mongoose.Schema({
    periodName: { type: String, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    totalRevenue: { type: Number, default: 0 },
    totalCostOfGoods: { type: Number, default: 0 },
    grossProfit: { type: Number, default: 0 },
    totalExpenses: { type: Number, default: 0 },
    netProfit: { type: Number, default: 0 },
    note: { type: String, default: '' }
}, { timestamps: true });

profitLossSchema.pre('save', function (next) {
    this.grossProfit = (this.totalRevenue || 0) - (this.totalCostOfGoods || 0);
    this.netProfit = this.grossProfit - (this.totalExpenses || 0);
    next();
});

module.exports = mongoose.model('ProfitLoss', profitLossSchema);
