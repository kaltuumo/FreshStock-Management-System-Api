const Supplier = require('../models/suppliersModels');
const { createSupplierSchema, updateSupplierSchema } = require('../middlewares/validator');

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

exports.createSupplier = async (req, res) => {
    let {
        fullname,
        companyName,
        phone,
        email,
        address,
        status
    } = req.body;

    try {
        const { error } = createSupplierSchema.validate({
            fullname,
            companyName,
            phone,
            email,
            address,
            status
        });

        if (error) {
            return res.status(401).json({
                success: false,
                message: error.details[0].message
            });
        }

        const newDoc = new Supplier({
            fullname,
            companyName,
            phone,
            email,
            address,
            status: status || 'Active'
        });

        const savedDoc = await newDoc.save();

        const created = formatMogadishuDateTime(savedDoc.createdAt);
        const updated = formatMogadishuDateTime(savedDoc.updatedAt);

        res.status(201).json({
            success: true,
            message: 'Supplier has been created',
            result: {
                _id: savedDoc._id,
                fullname: savedDoc.fullname,
                companyName: savedDoc.companyName,
                phone: savedDoc.phone,
                email: savedDoc.email,
                address: savedDoc.address,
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

exports.getSuppliers = async (req, res) => {
    try {
        const docs = await Supplier.find().sort({ createdAt: -1 });

        const formattedDocs = docs.map(doc => {
            const created = formatMogadishuDateTime(doc.createdAt);
            const updated = formatMogadishuDateTime(doc.updatedAt);

            return {
                _id: doc._id,
                fullname: doc.fullname,
                companyName: doc.companyName,
                phone: doc.phone,
                email: doc.email,
                address: doc.address,
                status: doc.status,
                createdDate: created.date,
                createdTime: created.time,
                updateDate: updated.date,
                updateTime: updated.time
            };
        });

        res.status(200).json({
            success: true,
            message: 'Suppliers fetched successfully',
            data: formattedDocs
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error fetching Suppliers'
        });
    }
};

exports.updateSupplier = async (req, res) => {
    let {
        fullname,
        companyName,
        phone,
        email,
        address,
        status
    } = req.body;

    const docId = req.params.id;

    try {
        const { error } = updateSupplierSchema.validate(req.body);
        if (error) {
            return res.status(401).json({
                success: false,
                message: error.details[0].message
            });
        }

        const existing = await Supplier.findById(docId);
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        if (fullname !== undefined) existing.fullname = fullname === '' && (fullname === 'supplierId' || fullname === 'customerId') ? null : fullname;
        if (companyName !== undefined) existing.companyName = companyName === '' && (companyName === 'supplierId' || companyName === 'customerId') ? null : companyName;
        if (phone !== undefined) existing.phone = phone === '' && (phone === 'supplierId' || phone === 'customerId') ? null : phone;
        if (email !== undefined) existing.email = email === '' && (email === 'supplierId' || email === 'customerId') ? null : email;
        if (address !== undefined) existing.address = address === '' && (address === 'supplierId' || address === 'customerId') ? null : address;
        if (status !== undefined) existing.status = status === '' && (status === 'supplierId' || status === 'customerId') ? null : status;

        const updatedDoc = await existing.save();
        const updated = formatMogadishuDateTime(updatedDoc.updatedAt);

        res.status(200).json({
            success: true,
            message: 'Supplier updated successfully',
            result: {
                _id: updatedDoc._id,
                fullname: updatedDoc.fullname,
                companyName: updatedDoc.companyName,
                phone: updatedDoc.phone,
                email: updatedDoc.email,
                address: updatedDoc.address,
                status: updatedDoc.status,
                updateDate: updated.date,
                updateTime: updated.time
            }
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error updating Supplier'
        });
    }
};

exports.deleteSupplier = async (req, res) => {
    const docId = req.params.id;

    try {
        const result = await Supplier.findByIdAndDelete(docId);
        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Supplier deleted successfully'
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: 'Error deleting Supplier'
        });
    }
};

