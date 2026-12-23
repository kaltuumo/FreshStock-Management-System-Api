const Report = require('../models/reportModels');
const { createReportSchema, updateReportSchema } = require('../middlewares/validator');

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

exports.createReport = async (req, res) => {
    let {
        title,
        reportType,
        startDate,
        endDate,
        generatedBy,
        summaryNote
    } = req.body;

    try {
        const { error } = createReportSchema.validate({
            title,
            reportType,
            startDate,
            endDate,
            generatedBy,
            summaryNote
        });

        if (error) {
            return res.status(401).json({
                success: false,
                message: error.details[0].message
            });
        }

        const newDoc = new Report({
            title,
            reportType,
            startDate,
            endDate,
            generatedBy,
            summaryNote
        });

        const savedDoc = await newDoc.save();

        const created = formatMogadishuDateTime(savedDoc.createdAt);
        const updated = formatMogadishuDateTime(savedDoc.updatedAt);

        res.status(201).json({
            success: true,
            message: 'Report has been created',
            result: {
                _id: savedDoc._id,
                title: savedDoc.title,
                reportType: savedDoc.reportType,
                startDate: savedDoc.startDate,
                endDate: savedDoc.endDate,
                generatedBy: savedDoc.generatedBy,
                summaryNote: savedDoc.summaryNote,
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

exports.getReports = async (req, res) => {
    try {
        const docs = await Report.find().sort({ createdAt: -1 });

        const formattedDocs = docs.map(doc => {
            const created = formatMogadishuDateTime(doc.createdAt);
            const updated = formatMogadishuDateTime(doc.updatedAt);

            return {
                _id: doc._id,
                title: doc.title,
                reportType: doc.reportType,
                startDate: doc.startDate,
                endDate: doc.endDate,
                generatedBy: doc.generatedBy,
                summaryNote: doc.summaryNote,
                createdDate: created.date,
                createdTime: created.time,
                updateDate: updated.date,
                updateTime: updated.time
            };
        });

        res.status(200).json({
            success: true,
            message: 'Reports fetched successfully',
            data: formattedDocs
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error fetching Reports'
        });
    }
};

exports.updateReport = async (req, res) => {
    let {
        title,
        reportType,
        startDate,
        endDate,
        generatedBy,
        summaryNote
    } = req.body;

    const docId = req.params.id;

    try {
        const { error } = updateReportSchema.validate(req.body);
        if (error) {
            return res.status(401).json({
                success: false,
                message: error.details[0].message
            });
        }

        const existing = await Report.findById(docId);
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Report not found'
            });
        }

        if (title !== undefined) existing.title = title === '' && (title === 'supplierId' || title === 'customerId') ? null : title;
        if (reportType !== undefined) existing.reportType = reportType === '' && (reportType === 'supplierId' || reportType === 'customerId') ? null : reportType;
        if (startDate !== undefined) existing.startDate = startDate === '' && (startDate === 'supplierId' || startDate === 'customerId') ? null : startDate;
        if (endDate !== undefined) existing.endDate = endDate === '' && (endDate === 'supplierId' || endDate === 'customerId') ? null : endDate;
        if (generatedBy !== undefined) existing.generatedBy = generatedBy === '' && (generatedBy === 'supplierId' || generatedBy === 'customerId') ? null : generatedBy;
        if (summaryNote !== undefined) existing.summaryNote = summaryNote === '' && (summaryNote === 'supplierId' || summaryNote === 'customerId') ? null : summaryNote;

        const updatedDoc = await existing.save();
        const updated = formatMogadishuDateTime(updatedDoc.updatedAt);

        res.status(200).json({
            success: true,
            message: 'Report updated successfully',
            result: {
                _id: updatedDoc._id,
                title: updatedDoc.title,
                reportType: updatedDoc.reportType,
                startDate: updatedDoc.startDate,
                endDate: updatedDoc.endDate,
                generatedBy: updatedDoc.generatedBy,
                summaryNote: updatedDoc.summaryNote,
                updateDate: updated.date,
                updateTime: updated.time
            }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error updating Report'
        });
    }
};

exports.deleteReport = async (req, res) => {
    const docId = req.params.id;

    try {
        const result = await Report.findByIdAndDelete(docId);
        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Report not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Report deleted successfully'
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error deleting Report'
        });
    }
};

exports.getSummaryReport = async (req, res) => {
    try {
        const StockIn = require('../models/stockInModels');
        const StockOut = require('../models/stockOutModels');
        const Expense = require('../models/expensesModels');
        const Supplier = require('../models/suppliersModels');
        const Customer = require('../models/customersModels');

        const [totalStockIns, totalStockOuts, totalExpenses, totalSuppliers, totalCustomers] = await Promise.all([
            StockIn.countDocuments(),
            StockOut.countDocuments(),
            Expense.countDocuments(),
            Supplier.countDocuments(),
            Customer.countDocuments()
        ]);

        res.status(200).json({
            success: true,
            message: 'Summary report fetched successfully',
            data: { totalStockIns, totalStockOuts, totalExpenses, totalSuppliers, totalCustomers }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ success: false, message: 'Error fetching summary report' });
    }
};

