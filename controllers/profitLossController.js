const ProfitLoss = require('../models/profitLossModels');
const { createProfitLossSchema, updateProfitLossSchema } = require('../middlewares/validator');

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

exports.createProfitLoss = async (req, res) => {
    let {
        periodName,
        startDate,
        endDate,
        totalRevenue,
        totalCostOfGoods,
        totalExpenses,
        note
    } = req.body;

    try {
        const { error } = createProfitLossSchema.validate({
            periodName,
            startDate,
            endDate,
            totalRevenue,
            totalCostOfGoods,
            totalExpenses,
            note
        });

        if (error) {
            return res.status(401).json({
                success: false,
                message: error.details[0].message
            });
        }

        const newDoc = new ProfitLoss({
            periodName,
            startDate,
            endDate,
            totalRevenue,
            totalCostOfGoods,
            totalExpenses,
            note
        });

        const savedDoc = await newDoc.save();

        const created = formatMogadishuDateTime(savedDoc.createdAt);
        const updated = formatMogadishuDateTime(savedDoc.updatedAt);

        res.status(201).json({
            success: true,
            message: 'ProfitLoss has been created',
            result: {
                _id: savedDoc._id,
                periodName: savedDoc.periodName,
                startDate: savedDoc.startDate,
                endDate: savedDoc.endDate,
                totalRevenue: savedDoc.totalRevenue,
                totalCostOfGoods: savedDoc.totalCostOfGoods,
                totalExpenses: savedDoc.totalExpenses,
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

exports.getProfitLosses = async (req, res) => {
    try {
        const docs = await ProfitLoss.find().sort({ createdAt: -1 });

        const formattedDocs = docs.map(doc => {
            const created = formatMogadishuDateTime(doc.createdAt);
            const updated = formatMogadishuDateTime(doc.updatedAt);

            return {
                _id: doc._id,
                periodName: doc.periodName,
                startDate: doc.startDate,
                endDate: doc.endDate,
                totalRevenue: doc.totalRevenue,
                totalCostOfGoods: doc.totalCostOfGoods,
                totalExpenses: doc.totalExpenses,
                note: doc.note,
                createdDate: created.date,
                createdTime: created.time,
                updateDate: updated.date,
                updateTime: updated.time
            };
        });

        res.status(200).json({
            success: true,
            message: 'ProfitLosses fetched successfully',
            data: formattedDocs
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error fetching ProfitLosses'
        });
    }
};

exports.updateProfitLoss = async (req, res) => {
    let {
        periodName,
        startDate,
        endDate,
        totalRevenue,
        totalCostOfGoods,
        totalExpenses,
        note
    } = req.body;

    const docId = req.params.id;

    try {
        const { error } = updateProfitLossSchema.validate(req.body);
        if (error) {
            return res.status(401).json({
                success: false,
                message: error.details[0].message
            });
        }

        const existing = await ProfitLoss.findById(docId);
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'ProfitLoss not found'
            });
        }

        if (periodName !== undefined) existing.periodName = periodName === '' && (periodName === 'supplierId' || periodName === 'customerId') ? null : periodName;
        if (startDate !== undefined) existing.startDate = startDate === '' && (startDate === 'supplierId' || startDate === 'customerId') ? null : startDate;
        if (endDate !== undefined) existing.endDate = endDate === '' && (endDate === 'supplierId' || endDate === 'customerId') ? null : endDate;
        if (totalRevenue !== undefined) existing.totalRevenue = totalRevenue === '' && (totalRevenue === 'supplierId' || totalRevenue === 'customerId') ? null : totalRevenue;
        if (totalCostOfGoods !== undefined) existing.totalCostOfGoods = totalCostOfGoods === '' && (totalCostOfGoods === 'supplierId' || totalCostOfGoods === 'customerId') ? null : totalCostOfGoods;
        if (totalExpenses !== undefined) existing.totalExpenses = totalExpenses === '' && (totalExpenses === 'supplierId' || totalExpenses === 'customerId') ? null : totalExpenses;
        if (note !== undefined) existing.note = note === '' && (note === 'supplierId' || note === 'customerId') ? null : note;

        const updatedDoc = await existing.save();
        const updated = formatMogadishuDateTime(updatedDoc.updatedAt);

        res.status(200).json({
            success: true,
            message: 'ProfitLoss updated successfully',
            result: {
                _id: updatedDoc._id,
                periodName: updatedDoc.periodName,
                startDate: updatedDoc.startDate,
                endDate: updatedDoc.endDate,
                totalRevenue: updatedDoc.totalRevenue,
                totalCostOfGoods: updatedDoc.totalCostOfGoods,
                totalExpenses: updatedDoc.totalExpenses,
                note: updatedDoc.note,
                updateDate: updated.date,
                updateTime: updated.time
            }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error updating ProfitLoss'
        });
    }
};

exports.deleteProfitLoss = async (req, res) => {
    const docId = req.params.id;

    try {
        const result = await ProfitLoss.findByIdAndDelete(docId);
        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'ProfitLoss not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'ProfitLoss deleted successfully'
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error deleting ProfitLoss'
        });
    }
};

exports.calculateLiveProfitLoss = async (req, res) => {
    try {
        const StockOut = require('../models/stockOutModels');
        const StockIn = require('../models/stockInModels');
        const Expense = require('../models/expensesModels');

        const stockOutAgg = await StockOut.aggregate([{ $group: { _id: null, total: { $sum: '$totalAmount' } } }]);
        const stockInAgg = await StockIn.aggregate([{ $group: { _id: null, total: { $sum: '$totalCost' } } }]);
        const expenseAgg = await Expense.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]);

        const totalRevenue = stockOutAgg[0]?.total || 0;
        const totalCostOfGoods = stockInAgg[0]?.total || 0;
        const totalExpenses = expenseAgg[0]?.total || 0;
        const grossProfit = totalRevenue - totalCostOfGoods;
        const netProfit = grossProfit - totalExpenses;

        res.status(200).json({
            success: true,
            message: 'Live Profit & Loss calculated successfully',
            data: { totalRevenue, totalCostOfGoods, grossProfit, totalExpenses, netProfit }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ success: false, message: 'Error calculating Profit & Loss' });
    }
};

