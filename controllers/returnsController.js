const Return = require('../models/returnsModels');

const {
  createReturnSchema,
  updateReturnSchema,
} = require('../middlewares/validator');

const VALID_STATUSES = [
  'Pending',
  'Approved',
  'Cancelled',
];

// Format Mogadishu Date & Time
const formatMogadishuDateTime = (dateValue) => {
  if (!dateValue) {
    return {
      date: null,
      time: null,
    };
  }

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

// Format Display Date
const formatDisplayDate = (dateValue) => {
  if (!dateValue) return '-';

  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Mogadishu',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(new Date(dateValue));
};

// CSV Escape
const csvEscape = (value) =>
  `"${String(value ?? '').replace(/"/g, '""')}"`;

// Format Return Response
const formatReturnResponse = (doc) => {
  const created = formatMogadishuDateTime(doc.createdAt);
  const updated = formatMogadishuDateTime(doc.updatedAt);

  return {
    _id: doc._id,
    returnNo: doc.returnNo,
    type: doc.type,
    product: doc.product,
    qty: doc.qty,

    // MUHIIM: lacagta Return-ka API-ga ha soo celiyo
    refundAmount: Number(doc.refundAmount || 0),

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

// Generate Return Number
const generateReturnNo = async () => {
  const count = await Return.countDocuments();

  return `RT-${String(count + 1).padStart(3, '0')}`;
};

// Build Filter
const buildReturnsFilter = ({
  search = '',
  type = '',
  status = '',
} = {}) => {
  const filter = {};

  if (type && ['Customer', 'Supplier'].includes(type)) {
    filter.type = type;
  }

  if (status && VALID_STATUSES.includes(status)) {
    filter.status = status;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(
      String(search).trim(),
      'i'
    );

    filter.$or = [
      { returnNo: regex },
      { product: regex },
      { reason: regex },
      { note: regex },
    ];
  }

  return filter;
};

// CREATE RETURN
exports.createReturn = async (req, res) => {
  try {
    const payload = {
      returnNo: req.body.returnNo
        ? String(req.body.returnNo).trim()
        : undefined,

      type: req.body.type || 'Customer',

      product: String(req.body.product || '').trim(),

      qty: Number(req.body.qty),

      // Lacagta laga jarayo Total Sales
      refundAmount:
        req.body.refundAmount !== undefined
          ? Number(req.body.refundAmount)
          : 0,

      date:
        req.body.date !== undefined
          ? String(req.body.date).trim()
          : formatDisplayDate(new Date()),

      status: req.body.status || 'Pending',

      reason:
        req.body.reason !== undefined
          ? String(req.body.reason).trim()
          : '',

      note:
        req.body.note !== undefined
          ? String(req.body.note).trim()
          : '',
    };

    const { error, value } = createReturnSchema.validate(payload);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const returnNo =
      value.returnNo || (await generateReturnNo());

    const newDoc = new Return({
      ...value,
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

    console.error('Create Return Error:', err);

    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};

// GET ALL RETURNS
exports.getReturns = async (req, res) => {
  try {
    const filter = buildReturnsFilter(req.query);

    const docs = await Return.find(filter)
      .sort({ createdAt: -1 });

    const allDocs = await Return.find(
      {},
      {
        type: 1,
        status: 1,
        refundAmount: 1,
      }
    );

    const stats = {
      total: allDocs.length,

      customer: allDocs.filter(
        (d) => d.type === 'Customer'
      ).length,

      supplier: allDocs.filter(
        (d) => d.type === 'Supplier'
      ).length,

      approved: allDocs.filter(
        (d) => d.status === 'Approved'
      ).length,

      pending: allDocs.filter(
        (d) => d.status === 'Pending'
      ).length,

      cancelled: allDocs.filter(
        (d) => d.status === 'Cancelled'
      ).length,

      // Wadarta lacagta Return-yada Approved
      approvedRefundAmount: allDocs
        .filter((d) => d.status === 'Approved')
        .reduce(
          (total, d) => total + Number(d.refundAmount || 0),
          0
        ),
    };

    return res.status(200).json({
      success: true,
      message: 'Returns fetched successfully',
      data: docs.map(formatReturnResponse),
      stats,
    });

  } catch (err) {
    console.error('Get Returns Error:', err);

    return res.status(500).json({
      success: false,
      message: 'Error fetching Returns',
    });
  }
};

// UPDATE RETURN
exports.updateReturn = async (req, res) => {
  const docId = req.params.id;

  try {
    const payload = { ...req.body };

    if (payload.product !== undefined) {
      payload.product = String(payload.product).trim();
    }

    if (payload.qty !== undefined) {
      payload.qty = Number(payload.qty);
    }

    if (payload.refundAmount !== undefined) {
      payload.refundAmount = Number(payload.refundAmount);
    }

    if (payload.date !== undefined && payload.date !== null) {
      payload.date = String(payload.date).trim();
    }

    if (payload.reason !== undefined && payload.reason !== null) {
      payload.reason = String(payload.reason).trim();
    }

    if (payload.note !== undefined && payload.note !== null) {
      payload.note = String(payload.note).trim();
    }

    const { error, value } = updateReturnSchema.validate(payload);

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

    if (value.type !== undefined) {
      existing.type = value.type;
    }

    if (value.product !== undefined) {
      existing.product = value.product;
    }

    if (value.qty !== undefined) {
      existing.qty = value.qty;
    }

    if (value.refundAmount !== undefined) {
      existing.refundAmount = value.refundAmount;
    }

    if (value.date !== undefined) {
      existing.date = value.date || '';
    }

    if (value.status !== undefined) {
      existing.status = value.status;
    }

    if (value.reason !== undefined) {
      existing.reason = value.reason || '';
    }

    if (value.note !== undefined) {
      existing.note = value.note || '';
    }

    const updatedDoc = await existing.save();

    return res.status(200).json({
      success: true,
      message: 'Return updated successfully',
      result: formatReturnResponse(updatedDoc),
    });

  } catch (err) {
    console.error('Update Return Error:', err);

    return res.status(500).json({
      success: false,
      message: 'Error updating Return',
    });
  }
};

// DELETE RETURN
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
    console.error('Delete Return Error:', err);

    return res.status(500).json({
      success: false,
      message: 'Error deleting Return',
    });
  }
};

// EXPORT RETURNS CSV
exports.exportReturnsCsv = async (req, res) => {
  try {
    const filter = buildReturnsFilter(req.query);

    const docs = await Return.find(filter)
      .sort({ createdAt: -1 });

    const rows = [
      [
        '#',
        'Return No.',
        'Type',
        'Product',
        'Qty',
        'Refund Amount',
        'Date',
        'Status',
        'Reason',
        'Note',
      ],

      ...docs.map((d, i) => [
        i + 1,
        d.returnNo,
        d.type,
        d.product,
        d.qty,
        Number(d.refundAmount || 0).toFixed(2),
        d.date || formatDisplayDate(d.createdAt),
        d.status,
        d.reason || '-',
        d.note || '-',
      ]),
    ];

    const csv =
      '\uFEFF' +
      rows
        .map((r) => r.map(csvEscape).join(','))
        .join('\r\n');

    res.setHeader(
      'Content-Type',
      'text/csv; charset=utf-8'
    );

    res.setHeader(
      'Content-Disposition',
      'attachment; filename="returns-report.csv"'
    );

    return res.status(200).send(csv);

  } catch (err) {
    console.error('Export Returns Error:', err);

    return res.status(500).json({
      success: false,
      message: 'Error exporting Returns CSV',
    });
  }
};