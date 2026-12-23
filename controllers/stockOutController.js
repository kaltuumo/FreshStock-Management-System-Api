const StockOut = require('../models/stockOutModels');
const { createStockOutSchema, updateStockOutSchema } = require('../middlewares/validator');

// Helper: Format date/time for Somalia timezone (Africa/Mogadishu)
const formatMogadishuDateTime = (dateValue) => {
    const dateObj = new Date(dateValue);
    const date = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Africa/Mogadishu'
    }).format(dateObj);
    const time = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Mogadishu',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    }).format(dateObj);
    return { date, time };
};

exports.createStockOut = async (req, res) => {
    const {
        itemName,
        itemCode,
        customerId,
        quantity,
        unitPrice,
        unit,
        paymentStatus,
        amountPaid,
        note
    } = req.body;

    try {
        const { error } = createStockOutSchema.validate({
            itemName,
            itemCode,
            customerId,
            quantity,
            unitPrice,
            unit,
            paymentStatus,
            amountPaid,
            note
        });

        if (error) {
            return res.status(401).json({
                success: false,
                message: error.details[0].message
            });
        }

        const newDoc = new StockOut({
            itemName,
            itemCode,
            customerId: customerId || null,
            quantity,
            unitPrice,
            unit,
            paymentStatus,
            amountPaid,
            note
        });

        const savedDoc = await newDoc.save();

        const created = formatMogadishuDateTime(savedDoc.createdAt);
        const updated = formatMogadishuDateTime(savedDoc.updatedAt);

        res.status(201).json({
            success: true,
            message: 'StockOut has been created',
            result: {
                _id: savedDoc._id,
                itemName: savedDoc.itemName,
                itemCode: savedDoc.itemCode,
                customerId: savedDoc.customerId,
                quantity: savedDoc.quantity,
                unitPrice: savedDoc.unitPrice,
                totalAmount: savedDoc.totalAmount,
                amountPaid: savedDoc.amountPaid,
                remaining: savedDoc.remaining,
                unit: savedDoc.unit,
                paymentStatus: savedDoc.paymentStatus,
                note: savedDoc.note,
                createdDate: created.date,
                createdTime: created.time,
                updateDate: updated.date,
                updateTime: updated.time
            }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Internal Server Error'
        });
    }
};

exports.getStockOuts = async (req, res) => {
    try {
        const docs = await StockOut.find().sort({ createdAt: -1 });

        const formattedDocs = docs.map((doc) => {
            const created = formatMogadishuDateTime(doc.createdAt);
            const updated = formatMogadishuDateTime(doc.updatedAt);

            return {
                _id: doc._id,
                itemName: doc.itemName,
                itemCode: doc.itemCode,
                customerId: doc.customerId,
                quantity: doc.quantity,
                unitPrice: doc.unitPrice,
                totalAmount: doc.totalAmount,
                amountPaid: doc.amountPaid,
                remaining: doc.remaining,
                unit: doc.unit,
                paymentStatus: doc.paymentStatus,
                note: doc.note,
                createdDate: created.date,
                createdTime: created.time,
                updateDate: updated.date,
                updateTime: updated.time
            };
        });

        res.status(200).json({
            success: true,
            message: 'StockOuts fetched successfully',
            data: formattedDocs
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error fetching StockOuts'
        });
    }
};

exports.updateStockOut = async (req, res) => {
    const {
        itemName,
        itemCode,
        customerId,
        quantity,
        unitPrice,
        unit,
        paymentStatus,
        amountPaid,
        note
    } = req.body;

    const docId = req.params.id;

    try {
        const { error } = updateStockOutSchema.validate(req.body);
        if (error) {
            return res.status(401).json({
                success: false,
                message: error.details[0].message
            });
        }

        const existing = await StockOut.findById(docId);
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'StockOut not found'
            });
        }

        if (itemName !== undefined) existing.itemName = itemName;
        if (itemCode !== undefined) existing.itemCode = itemCode;
        if (customerId !== undefined) existing.customerId = customerId === '' ? null : customerId;
        if (quantity !== undefined) existing.quantity = quantity;
        if (unitPrice !== undefined) existing.unitPrice = unitPrice;
        if (unit !== undefined) existing.unit = unit;
        if (paymentStatus !== undefined) existing.paymentStatus = paymentStatus;
        if (amountPaid !== undefined) existing.amountPaid = amountPaid;
        if (note !== undefined) existing.note = note;

        const updatedDoc = await existing.save();
        const updated = formatMogadishuDateTime(updatedDoc.updatedAt);

        res.status(200).json({
            success: true,
            message: 'StockOut updated successfully',
            result: {
                _id: updatedDoc._id,
                itemName: updatedDoc.itemName,
                itemCode: updatedDoc.itemCode,
                customerId: updatedDoc.customerId,
                quantity: updatedDoc.quantity,
                unitPrice: updatedDoc.unitPrice,
                totalAmount: updatedDoc.totalAmount,
                amountPaid: updatedDoc.amountPaid,
                remaining: updatedDoc.remaining,
                unit: updatedDoc.unit,
                paymentStatus: updatedDoc.paymentStatus,
                note: updatedDoc.note,
                updateDate: updated.date,
                updateTime: updated.time
            }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error updating StockOut'
        });
    }
};

exports.deleteStockOut = async (req, res) => {
    const docId = req.params.id;

    try {
        const result = await StockOut.findByIdAndDelete(docId);
        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'StockOut not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'StockOut deleted successfully'
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error deleting StockOut'
        });
    }
};

exports.getPendingStockOuts = async (req, res) => {
    try {
        const pending = await StockOut.find({ remaining: { $gt: 0 } });
        res.status(200).json({
            success: true,
            message: 'Pending StockOuts fetched successfully',
            data: pending
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error fetching pending StockOuts'
        });
    }
};

exports.getStockOutStatistics = async (req, res) => {
    try {
        const totalRecords = await StockOut.countDocuments();
        const agg = await StockOut.aggregate([
            {
                $group: {
                    _id: null,
                    totalQuantity: { $sum: '$quantity' },
                    totalRevenue: { $sum: '$totalAmount' },
                    totalPaid: { $sum: '$amountPaid' },
                    totalRemaining: { $sum: '$remaining' }
                }
            }
        ]);
        res.status(200).json({
            success: true,
            message: 'StockOut statistics fetched successfully',
            data: {
                totalRecords,
                totalQuantity: agg[0]?.totalQuantity || 0,
                totalRevenue: agg[0]?.totalRevenue || 0,
                totalPaid: agg[0]?.totalPaid || 0,
                totalRemaining: agg[0]?.totalRemaining || 0
            }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error fetching StockOut statistics'
        });
    }
};