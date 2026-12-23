const StockIn = require('../models/stockInModels');
const { createStockInSchema, updateStockInSchema } = require('../middlewares/validator');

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

exports.createStockIn = async (req, res) => {
    let {
        itemName,
        itemCode,
        category,
        supplierId,
        quantity,
        unitPrice,
        unit,
        expiryDate,
        note,
        status
    } = req.body;

    try {
        const { error } = createStockInSchema.validate({
            itemName,
            itemCode,
            category,
            supplierId,
            quantity,
            unitPrice,
            unit,
            expiryDate,
            note,
            status
        });

        if (error) {
            return res.status(401).json({
                success: false,
                message: error.details[0].message
            });
        }

        const newDoc = new StockIn({
            itemName,
            itemCode,
            category,
            supplierId: supplierId || null,
            quantity,
            unitPrice,
            unit,
            expiryDate,
            note,
            status: status || 'Active'
        });

        const savedDoc = await newDoc.save();

        const created = formatMogadishuDateTime(savedDoc.createdAt);
        const updated = formatMogadishuDateTime(savedDoc.updatedAt);

        res.status(201).json({
            success: true,
            message: 'StockIn has been created',
            result: {
                _id: savedDoc._id,
                itemName: savedDoc.itemName,
                itemCode: savedDoc.itemCode,
                category: savedDoc.category,
                supplierId: savedDoc.supplierId,
                quantity: savedDoc.quantity,
                unitPrice: savedDoc.unitPrice,
                unit: savedDoc.unit,
                expiryDate: savedDoc.expiryDate,
                note: savedDoc.note,
                status: savedDoc.status,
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

exports.getStockIns = async (req, res) => {
    try {
        const docs = await StockIn.find().sort({ createdAt: -1 });

        const formattedDocs = docs.map(doc => {
            const created = formatMogadishuDateTime(doc.createdAt);
            const updated = formatMogadishuDateTime(doc.updatedAt);

            return {
                _id: doc._id,
                itemName: doc.itemName,
                itemCode: doc.itemCode,
                category: doc.category,
                supplierId: doc.supplierId,
                quantity: doc.quantity,
                unitPrice: doc.unitPrice,
                unit: doc.unit,
                expiryDate: doc.expiryDate,
                note: doc.note,
                status: doc.status,
                createdDate: created.date,
                createdTime: created.time,
                updateDate: updated.date,
                updateTime: updated.time
            };
        });

        res.status(200).json({
            success: true,
            message: 'StockIns fetched successfully',
            data: formattedDocs
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error fetching StockIns'
        });
    }
};exports.updateStockIn = async (req, res) => {
    const docId = req.params.id;

    const {
        id,
        _id,
        createdDate,
        createdTime,
        updateDate,
        updateTime,
        ...payload
    } = req.body;

    let {
        itemName,
        itemCode,
        category,
        supplierId,
        quantity,
        unitPrice,
        unit,
        expiryDate,
        note,
        status
    } = payload;

    try {
        const { error } = updateStockInSchema.validate(payload);
        if (error) {
            return res.status(401).json({
                success: false,
                message: error.details[0].message
            });
        }

        const existing = await StockIn.findById(docId);
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'StockIn not found'
            });
        }

        if (itemName !== undefined) existing.itemName = itemName;
        if (itemCode !== undefined) existing.itemCode = itemCode;
        if (category !== undefined) existing.category = category;
        if (supplierId !== undefined) existing.supplierId = supplierId || null;
        if (quantity !== undefined) existing.quantity = quantity;
        if (unitPrice !== undefined) existing.unitPrice = unitPrice;
        if (unit !== undefined) existing.unit = unit;
        if (expiryDate !== undefined) existing.expiryDate = expiryDate;
        if (note !== undefined) existing.note = note;
        if (status !== undefined) existing.status = status;

        const updatedDoc = await existing.save();
        const updated = formatMogadishuDateTime(updatedDoc.updatedAt);

        res.status(200).json({
            success: true,
            message: 'StockIn updated successfully',
            result: {
                _id: updatedDoc._id,
                itemName: updatedDoc.itemName,
                itemCode: updatedDoc.itemCode,
                category: updatedDoc.category,
                supplierId: updatedDoc.supplierId,
                quantity: updatedDoc.quantity,
                unitPrice: updatedDoc.unitPrice,
                unit: updatedDoc.unit,
                expiryDate: updatedDoc.expiryDate,
                note: updatedDoc.note,
                status: updatedDoc.status,
                updateDate: updated.date,
                updateTime: updated.time
            }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error updating StockIn'
        });
    }
}; 
exports.deleteStockIn = async (req, res) => {
    const docId = req.params.id;

    try {
        const result = await StockIn.findByIdAndDelete(docId);
        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'StockIn not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'StockIn deleted successfully'
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error deleting StockIn'
        });
    }
};

exports.getStockInStatistics = async (req, res) => {
    try {
        const totalRecords = await StockIn.countDocuments();
        const agg = await StockIn.aggregate([
            { $group: { _id: null, totalQuantity: { $sum: '$quantity' }, totalCost: { $sum: '$totalCost' } } }
        ]);
        res.status(200).json({
            success: true,
            message: 'StockIn statistics fetched successfully',
            data: {
                totalRecords,
                totalQuantity: agg[0]?.totalQuantity || 0,
                totalCost: agg[0]?.totalCost || 0
            }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ success: false, message: 'Error fetching StockIn statistics' });
    }
};

