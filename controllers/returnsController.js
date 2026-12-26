const Return = require('../models/returnsModels');
const { createReturnSchema, updateReturnSchema } = require('../middlewares/validator');

const formatMogadishuDateTime = (dateValue) => {
  if (!dateValue) return { date: null, time: null };
  const dateObj = new Date(dateValue);
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Mogadishu',
  }).format(dateObj);
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Mogadishu',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(dateObj);
  return { date, time };
};

const formatDisplayDate = (dateValue) => {
  if (!dateValue) return '-';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Mogadishu',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(new Date(dateValue));
};

const csvEscape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

const formatReturnResponse = (doc) => {
  const created = formatMogadishuDateTime(doc.createdAt);
  const updated = formatMogadishuDateTime(doc.updatedAt);

  return {
    _id: doc._id,
    returnNo: doc.returnNo,
    type: doc.type,
    product: doc.product,
    qty: doc.qty,
    date: doc.date || formatDisplayDate(doc.createdAt),
    status: doc.status,
    reason: doc.reason || '',
    note: doc.note || '',
    createdDate: created.date,
    createdTime: created.time,
    updateDate: updated.date,
    updateTime: updated.time,
  };
};

const generateReturnNo = async () => {
  const count = await Return.countDocuments();
  return `RT-${String(count + 1).padStart(3, '0')}`;
};

exports.createReturn = async (req, res) => {
  try {
    const payload = {
      returnNo: req.body.returnNo ? String(req.body.returnNo).trim() : undefined,
      type: req.body.type || 'Customer',
      product: String(req.body.product || '').trim(),
      qty: Number(req.body.qty),
      date: req.body.date !== undefined ? String(req.body.date).trim() : formatDisplayDate(new Date()),
      status: req.body.status || 'Pending',
      reason: req.body.reason !== undefined ? String(req.body.reason).trim() : '',
      note: req.body.note !== undefined ? String(req.body.note).trim() : '',
    };

    const { error } = createReturnSchema.validate(payload);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const returnNo = payload.returnNo || (await generateReturnNo());

    const newDoc = new Return({
      ...payload,
      returnNo,
    });

    const savedDoc = await newDoc.save();

    return res.status(201).json({
      success: true,
      message: 'Return has been created',
      result: formatReturnResponse(savedDoc),
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Return number already exists',
      });
    }
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};

exports.getReturns = async (req, res) => {
  try {
    const { search = '', type = '', status = '' } = req.query;
    const filter = {};

    if (type && ['Customer', 'Supplier'].includes(type)) {
      filter.type = type;
    }
    if (status && ['Pending', 'Approved'].includes(status)) {
      filter.status = status;
    }
    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ returnNo: regex }, { product: regex }, { reason: regex }];
    }

    const docs = await Return.find(filter).sort({ createdAt: -1 });
    const allDocs = await Return.find({}, { type: 1, status: 1 });

    const stats = {
      total: allDocs.length,
      customer: allDocs.filter((d) => d.type === 'Customer').length,
      supplier: allDocs.filter((d) => d.type === 'Supplier').length,
      approved: allDocs.filter((d) => d.status === 'Approved').length,
      pending: allDocs.filter((d) => d.status === 'Pending').length,
    };

    return res.status(200).json({
      success: true,
      message: 'Returns fetched successfully',
      data: docs.map(formatReturnResponse),
      stats,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error fetching Returns',
    });
  }
};

exports.updateReturn = async (req, res) => {
  const docId = req.params.id;

  try {
    const { error } = updateReturnSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const existing = await Return.findById(docId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Return not found',
      });
    }

    const { type, product, qty, date, status, reason, note } = req.body;
    if (type !== undefined) existing.type = type;
    if (product !== undefined) existing.product = String(product).trim();
    if (qty !== undefined) existing.qty = Number(qty);
    if (date !== undefined) existing.date = String(date).trim();
    if (status !== undefined) existing.status = status;
    if (reason !== undefined) existing.reason = String(reason).trim();
    if (note !== undefined) existing.note = String(note).trim();

    const updatedDoc = await existing.save();

    return res.status(200).json({
      success: true,
      message: 'Return updated successfully',
      result: formatReturnResponse(updatedDoc),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error updating Return',
    });
  }
};

exports.deleteReturn = async (req, res) => {
  const docId = req.params.id;

  try {
    const result = await Return.findByIdAndDelete(docId);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Return not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Return deleted successfully',
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error deleting Return',
    });
  }
};

exports.exportReturnsCsv = async (req, res) => {
  try {
    const { search = '', type = '', status = '' } = req.query;
    const filter = {};

    if (type && ['Customer', 'Supplier'].includes(type)) filter.type = type;
    if (status && ['Pending', 'Approved'].includes(status)) filter.status = status;
    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ returnNo: regex }, { product: regex }, { reason: regex }];
    }

    const docs = await Return.find(filter).sort({ createdAt: -1 });
    const rows = [
      ['#', 'Return No.', 'Type', 'Product', 'Qty', 'Date', 'Status', 'Reason', 'Note'],
      ...docs.map((d, i) => [
        i + 1,
        d.returnNo,
        d.type,
        d.product,
        d.qty,
        d.date || formatDisplayDate(d.createdAt),
        d.status,
        d.reason || '-',
        d.note || '-',
      ]),
    ];

    const csv = '\uFEFF' + rows.map((r) => r.map(csvEscape).join(',')).join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="returns-report.csv"');
    return res.status(200).send(csv);
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error exporting Returns CSV',
    });
  }
};