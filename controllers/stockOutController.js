const mongoose = require('mongoose');
const StockOut = require('../models/stockOutModels');
const {
  createStockOutSchema,
  updateStockOutSchema,
} = require('../middlewares/validator');

const ALLOWED_PAYMENT_STATUSES = ['Paid', 'Partial', 'Pending'];
const ALLOWED_REASONS = ['Sale', 'Damage', 'Expired', 'Return', 'Other'];
const ALLOWED_STATUSES = ['Done', 'Pending'];

const toNum = (val, fb = 0) => {
  const n = Number(val);
  return Number.isFinite(n) ? n : fb;
};

const round2 = (val) => Number(toNum(val, 0).toFixed(2));

const normalizeReason = (val) =>
  ALLOWED_REASONS.includes(val) ? val : 'Other';

const normalizeStatus = (doc) => {
  if (ALLOWED_STATUSES.includes(doc?.status)) return doc.status;
  return doc?.paymentStatus === 'Pending' ? 'Pending' : 'Done';
};

const computePaymentFields = ({
  quantity,
  unitPrice,
  amountPaid,
  paymentStatus,
  status,
  fallbackPaid = 0,
}) => {
  const required = Math.max(0, round2(toNum(quantity, 0) * toNum(unitPrice, 0)));

  if (required === 0) {
    return {
      totalAmount: 0,
      amountPaid: 0,
      remaining: 0,
      paymentStatus: status === 'Pending' ? 'Pending' : 'Paid',
    };
  }

  const rawStatus = ALLOWED_PAYMENT_STATUSES.includes(paymentStatus)
    ? paymentStatus
    : status === 'Pending'
      ? 'Pending'
      : 'Paid';

  let paid = fallbackPaid;
  if (amountPaid !== undefined && amountPaid !== null && amountPaid !== '') {
    paid = Math.max(0, Math.min(required, round2(amountPaid)));
  } else if (rawStatus === 'Paid') {
    paid = required;
  } else if (rawStatus === 'Pending') {
    paid = 0;
  } else {
    paid = Math.max(0, Math.min(required, round2(fallbackPaid)));
  }

  let finalStatus = rawStatus;
  if (paid >= required) {
    paid = required;
    finalStatus = 'Paid';
  } else if (paid > 0) {
    finalStatus = 'Partial';
  } else {
    paid = 0;
    finalStatus = 'Pending';
  }

  const remaining = Math.max(0, round2(required - paid));

  return {
    totalAmount: required,
    amountPaid: paid,
    remaining,
    paymentStatus: finalStatus,
  };
};

const formatMogadishuDateTime = (dateValue) => {
  if (!dateValue) return { date: null, time: null, displayDate: null };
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

  const displayDate = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Mogadishu',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(dateObj);

  return { date, time, displayDate };
};

const formatStockOutResponse = (doc, includeCreated = true) => {
  const created = formatMogadishuDateTime(doc.createdAt);
  const updated = formatMogadishuDateTime(doc.updatedAt);
  const status = normalizeStatus(doc);
  const reason = normalizeReason(doc.reason);

  const payment = computePaymentFields({
    quantity: doc.quantity,
    unitPrice: doc.unitPrice,
    amountPaid: doc.amountPaid,
    paymentStatus: doc.paymentStatus,
    status,
    fallbackPaid: doc.paymentStatus === 'Paid' ? doc.totalAmount : 0,
  });

  const base = {
    _id: doc._id,
    itemName: doc.itemName,
    itemCode: doc.itemCode,
    customerId: doc.customerId,
    quantity: toNum(doc.quantity, 0),
    unitPrice: toNum(doc.unitPrice, 0),
    totalAmount: payment.totalAmount,
    required: payment.totalAmount,
    amountPaid: payment.amountPaid,
    paid: payment.amountPaid,
    remaining: payment.remaining,
    unit: doc.unit || 'pcs',
    reason,
    status,
    paymentStatus: payment.paymentStatus,
    note: doc.note || '',
    date: created.displayDate,
    updateDate: updated.date,
    updateTime: updated.time,
  };

  if (includeCreated) {
    return {
      ...base,
      createdDate: created.date,
      createdTime: created.time,
    };
  }

  return base;
};

exports.createStockOut = async (req, res) => {
  try {
    const rawCustomerId = req.body.customerId;
    const validCustomerId =
      rawCustomerId && mongoose.Types.ObjectId.isValid(String(rawCustomerId))
        ? String(rawCustomerId)
        : null;

    const status = ALLOWED_STATUSES.includes(req.body.status)
      ? req.body.status
      : req.body.paymentStatus === 'Pending'
        ? 'Pending'
        : 'Done';

    const payload = {
      itemName: String(req.body.itemName || '').trim(),
      itemCode: String(req.body.itemCode || '').trim(),
      customerId: validCustomerId,
      quantity: toNum(req.body.quantity, 0),
      unitPrice:
        req.body.unitPrice !== undefined && req.body.unitPrice !== ''
          ? toNum(req.body.unitPrice, 0)
          : 0,
      unit: req.body.unit ? String(req.body.unit).trim() : 'pcs',
      reason: normalizeReason(req.body.reason),
      status,
      paymentStatus: ALLOWED_PAYMENT_STATUSES.includes(req.body.paymentStatus)
        ? req.body.paymentStatus
        : status === 'Pending'
          ? 'Pending'
          : 'Paid',
      amountPaid:
        req.body.amountPaid !== undefined && req.body.amountPaid !== ''
          ? toNum(req.body.amountPaid, 0)
          : undefined,
      note: req.body.note !== undefined ? String(req.body.note).trim() : '',
    };

    const { error, value } = createStockOutSchema.validate(payload, {
      allowUnknown: true,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const payment = computePaymentFields({
      quantity: value.quantity,
      unitPrice: value.unitPrice,
      amountPaid: value.amountPaid,
      paymentStatus: value.paymentStatus,
      status: value.status,
      fallbackPaid: 0,
    });

    const newDoc = new StockOut({
      itemName: value.itemName,
      itemCode: value.itemCode,
      customerId: value.customerId || null,
      quantity: value.quantity,
      unitPrice: value.unitPrice,
      totalAmount: payment.totalAmount,
      amountPaid: payment.amountPaid,
      remaining: payment.remaining,
      unit: value.unit || 'pcs',
      reason: value.reason,
      status: value.status,
      paymentStatus: payment.paymentStatus,
      note: value.note || '',
    });

    const savedDoc = await newDoc.save();

    return res.status(201).json({
      success: true,
      message: 'StockOut has been created',
      result: formatStockOutResponse(savedDoc, true),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};

exports.getStockOuts = async (req, res) => {
  try {
    const docs = await StockOut.find().sort({ createdAt: -1 });
    const formattedDocs = docs.map((doc) => formatStockOutResponse(doc, true));

    const reasonsSet = new Set(formattedDocs.map((r) => r.reason));
    const stats = formattedDocs.reduce(
      (acc, r) => {
        acc.totalQuantity += toNum(r.quantity, 0);
        acc.totalRevenue += toNum(r.totalAmount, 0);
        acc.totalPaid += toNum(r.amountPaid, 0);
        acc.totalRemaining += toNum(r.remaining, 0);
        return acc;
      },
      {
        totalRecords: formattedDocs.length,
        reasonsCount: reasonsSet.size,
        latestDate: formattedDocs[0]?.createdDate || '-',
        totalQuantity: 0,
        totalRevenue: 0,
        totalPaid: 0,
        totalRemaining: 0,
      }
    );

    return res.status(200).json({
      success: true,
      message: 'StockOuts fetched successfully',
      stats,
      data: formattedDocs,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error fetching StockOuts',
    });
  }
};

exports.updateStockOut = async (req, res) => {
  const docId = String(req.params.id || '').trim();
  if (!mongoose.Types.ObjectId.isValid(docId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid StockOut ID',
    });
  }

  try {
    const body = { ...req.body };
    if (body.customerId === '') body.customerId = null;

    const { error, value } = updateStockOutSchema.validate(body, {
      allowUnknown: true,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const existing = await StockOut.findById(docId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'StockOut not found',
      });
    }

    if (value.itemName !== undefined) existing.itemName = value.itemName;
    if (value.itemCode !== undefined) existing.itemCode = value.itemCode;
    if (value.customerId !== undefined) {
      existing.customerId =
        value.customerId && mongoose.Types.ObjectId.isValid(String(value.customerId))
          ? value.customerId
          : null;
    }
    if (value.quantity !== undefined) existing.quantity = toNum(value.quantity, existing.quantity);
    if (value.unitPrice !== undefined) existing.unitPrice = toNum(value.unitPrice, existing.unitPrice);
    if (value.unit !== undefined) existing.unit = value.unit;
    if (value.reason !== undefined) existing.reason = normalizeReason(value.reason);
    if (value.note !== undefined) existing.note = value.note;

    const nextStatus = ALLOWED_STATUSES.includes(value.status)
      ? value.status
      : normalizeStatus(existing);
    existing.status = nextStatus;

    const nextPaymentStatus =
      value.paymentStatus !== undefined &&
      ALLOWED_PAYMENT_STATUSES.includes(value.paymentStatus)
        ? value.paymentStatus
        : nextStatus === 'Pending'
          ? 'Pending'
          : existing.paymentStatus;

    const payment = computePaymentFields({
      quantity: existing.quantity,
      unitPrice: existing.unitPrice,
      amountPaid:
        value.amountPaid !== undefined ? value.amountPaid : existing.amountPaid,
      paymentStatus: nextPaymentStatus,
      status: nextStatus,
      fallbackPaid:
        nextPaymentStatus === 'Paid' ? existing.totalAmount : existing.amountPaid,
    });

    existing.totalAmount = payment.totalAmount;
    existing.amountPaid = payment.amountPaid;
    existing.remaining = payment.remaining;
    existing.paymentStatus = payment.paymentStatus;

    const updatedDoc = await existing.save();

    return res.status(200).json({
      success: true,
      message: 'StockOut updated successfully',
      result: formatStockOutResponse(updatedDoc, false),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error updating StockOut',
    });
  }
};

exports.deleteStockOut = async (req, res) => {
  const docId = String(req.params.id || '').trim();
  if (!mongoose.Types.ObjectId.isValid(docId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid StockOut ID',
    });
  }

  try {
    const result = await StockOut.findByIdAndDelete(docId);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'StockOut not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'StockOut deleted successfully',
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error deleting StockOut',
    });
  }
};

exports.getPendingStockOuts = async (req, res) => {
  try {
    const pending = await StockOut.find({
      $or: [{ status: 'Pending' }, { remaining: { $gt: 0 } }],
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: 'Pending StockOuts fetched successfully',
      data: pending.map((doc) => formatStockOutResponse(doc, true)),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error fetching pending StockOuts',
    });
  }
};

exports.getStockOutStatistics = async (req, res) => {
  try {
    const docs = await StockOut.find().lean();
    const totalRecords = docs.length;
    const reasonsSet = new Set(docs.map((d) => normalizeReason(d.reason)));
    const latestDoc = docs
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

    const agg = docs.reduce(
      (acc, d) => {
        acc.totalQuantity += toNum(d.quantity, 0);
        acc.totalRevenue += toNum(d.totalAmount, 0);
        acc.totalPaid += toNum(d.amountPaid, 0);
        acc.totalRemaining += toNum(d.remaining, 0);
        return acc;
      },
      { totalQuantity: 0, totalRevenue: 0, totalPaid: 0, totalRemaining: 0 }
    );

    return res.status(200).json({
      success: true,
      message: 'StockOut statistics fetched successfully',
      data: {
        totalRecords,
        reasonsCount: reasonsSet.size,
        latestDate: latestDoc
          ? formatMogadishuDateTime(latestDoc.createdAt).date
          : '-',
        totalQuantity: agg.totalQuantity,
        totalRevenue: round2(agg.totalRevenue),
        totalPaid: round2(agg.totalPaid),
        totalRemaining: round2(agg.totalRemaining),
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error fetching StockOut statistics',
    });
  }
};