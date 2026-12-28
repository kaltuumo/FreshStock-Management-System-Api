const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
    fullname: { type: String, required: true },
    invoiceNumber: { type: String, unique: true, sparse: true },
    phone: { type: String, required: true },
    email: { type: String, default: '' },
    address: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' }
}, { timestamps: true });

module.exports = mongoose.model('Customer', customerSchema);