const Expense = require('../models/expensesModels');
const { createExpenseSchema, updateExpenseSchema } = require('../middlewares/validator');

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

exports.createExpense = async (req, res) => {
    let {
        title,
        category,
        amount,
        paymentMethod,
        note,
        status
    } = req.body;

    try {
        const { error } = createExpenseSchema.validate({
            title,
            category,
            amount,
            paymentMethod,
            note,
            status
        });

        if (error) {
            return res.status(401).json({
                success: false,
                message: error.details[0].message
            });
        }

        const newDoc = new Expense({
            title,
            category,
            amount,
            paymentMethod,
            note,
            status: status || 'Active'
        });

        const savedDoc = await newDoc.save();

        const created = formatMogadishuDateTime(savedDoc.createdAt);
        const updated = formatMogadishuDateTime(savedDoc.updatedAt);

        res.status(201).json({
            success: true,
            message: 'Expense has been created',
            result: {
                _id: savedDoc._id,
                title: savedDoc.title,
                category: savedDoc.category,
                amount: savedDoc.amount,
                paymentMethod: savedDoc.paymentMethod,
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

exports.getExpenses = async (req, res) => {
    try {
        const docs = await Expense.find().sort({ createdAt: -1 });

        const formattedDocs = docs.map(doc => {
            const created = formatMogadishuDateTime(doc.createdAt);
            const updated = formatMogadishuDateTime(doc.updatedAt);

            return {
                _id: doc._id,
                title: doc.title,
                category: doc.category,
                amount: doc.amount,
                paymentMethod: doc.paymentMethod,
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
            message: 'Expenses fetched successfully',
            data: formattedDocs
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error fetching Expenses'
        });
    }
};

exports.updateExpense = async (req, res) => {
    let {
        title,
        category,
        amount,
        paymentMethod,
        note,
        status
    } = req.body;

    const docId = req.params.id;

    try {
        const { error } = updateExpenseSchema.validate(req.body);
        if (error) {
            return res.status(401).json({
                success: false,
                message: error.details[0].message
            });
        }

        const existing = await Expense.findById(docId);
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        if (title !== undefined) existing.title = title === '' && (title === 'supplierId' || title === 'customerId') ? null : title;
        if (category !== undefined) existing.category = category === '' && (category === 'supplierId' || category === 'customerId') ? null : category;
        if (amount !== undefined) existing.amount = amount === '' && (amount === 'supplierId' || amount === 'customerId') ? null : amount;
        if (paymentMethod !== undefined) existing.paymentMethod = paymentMethod === '' && (paymentMethod === 'supplierId' || paymentMethod === 'customerId') ? null : paymentMethod;
        if (note !== undefined) existing.note = note === '' && (note === 'supplierId' || note === 'customerId') ? null : note;
        if (status !== undefined) existing.status = status === '' && (status === 'supplierId' || status === 'customerId') ? null : status;

        const updatedDoc = await existing.save();
        const updated = formatMogadishuDateTime(updatedDoc.updatedAt);

        res.status(200).json({
            success: true,
            message: 'Expense updated successfully',
            result: {
                _id: updatedDoc._id,
                title: updatedDoc.title,
                category: updatedDoc.category,
                amount: updatedDoc.amount,
                paymentMethod: updatedDoc.paymentMethod,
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
            message: 'Error updating Expense'
        });
    }
};

exports.deleteExpense = async (req, res) => {
    const docId = req.params.id;

    try {
        const result = await Expense.findByIdAndDelete(docId);
        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Expense deleted successfully'
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error deleting Expense'
        });
    }
};

