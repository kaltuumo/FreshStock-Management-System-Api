const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
    title: { type: String, required: true },
    reportType: { type: String, enum: ['StockIn', 'StockOut', 'Expenses', 'ProfitLoss', 'Suppliers', 'Customers', 'Summary'], required: true },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    summaryNote: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);
