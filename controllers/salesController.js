const mongoose = require('mongoose');
const Sale = require('../models/salesModel');
const { createSaleSchema, updateSaleSchema } = require('../middlewares/validator');

const ALLOWED_METHODS = ['Cash', 'Mobile', 'Card'];
const ALLOWED_STATUSES = ['Paid', 'Partial', 'Pending', 'Cancelled'];

const toNum = (val, fb = 0) => {
  const n = Number(val);
  return Number.isFinite(n) ? n : fb;
};

const round2 = (val) => Number(toNum(val, 0).toFixed(2));

const computePaymentFields = ({
  amount,
  amountPaid,
  status,
  fallbackPaid = 0,
}) => {
  const required = Math.max(0, round2(amount));
  const rawStatus = ALLOWED_STATUSES.includes(status) ? status : 'Paid';

  let paid = fallbackPaid;
  if (amountPaid !== undefined && amountPaid !== null && amountPaid !== '') {
    paid = Math.max(0, Math.min(required, round2(amountPaid)));
  } else if (rawStatus === 'Paid') {
    paid = required;
  } else if (rawStatus === 'Pending' || rawStatus === 'Cancelled') {
    paid = 0;
  } else if (rawStatus === 'Partial') {
    paid = Math.max(0, Math.min(required, round2(fallbackPaid)));
  }

  let finalStatus = rawStatus;
  if (rawStatus !== 'Cancelled') {
    if (required > 0 && paid >= required) {
      paid = required;
      finalStatus = 'Paid';
    } else if (paid > 0 && paid < required) {
      finalStatus = 'Partial';
    } else if (paid === 0 && rawStatus === 'Partial') {
      finalStatus = 'Pending';
    }
  }

  const remaining = Math.max(0, round2(required - paid));

  return {
    amount: required,
    amountPaid: paid,
    remaining,
    status: finalStatus,
  };
};

const normalizeMethod = (method) => {
  if (!method) return undefined;
  const raw = String(method).trim();
  if (ALLOWED_METHODS.includes(raw)) return raw;
  if (['Mobile Money', 'EVC Plus', 'e-Dahab', 'Premier Bank'].includes(raw)) {
    return 'Mobile';
  }
  return 'Cash';
};

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

const formatSaleResponse = (doc, includeCreated = true) => {
  const created = formatMogadishuDateTime(doc.createdAt);
  const updated = formatMogadishuDateTime(doc.updatedAt);

  const payment = computePaymentFields({
    amount: doc.amount,
    amountPaid: doc.amountPaid,
    status: doc.status,
    fallbackPaid: doc.status === 'Paid' ? doc.amount : 0,
  });

  const base = {
    _id: doc._id,
    invoice: doc.invoice,
    customer: doc.customer,
    customerId: doc.customerId,
    quantity: toNum(doc.quantity, 0),
    unitPrice: toNum(doc.unitPrice, 0),
    amount: payment.amount,
    required: payment.amount,
    amountPaid: payment.amountPaid,
    paid: payment.amountPaid,
    remaining: payment.remaining,
    method: doc.method,
    items: doc.items,
    note: doc.note,
    status: doc.status,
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

const generateNextInvoice = async () => {
  const latest = await Sale.findOne().sort({ createdAt: -1 }).select('invoice');
  if (!latest || !latest.invoice) return 'INV-001';

  const match = String(latest.invoice).match(/(\d+)$/);
  const nextNum = match ? parseInt(match[1], 10) + 1 : 1;
  return `INV-${String(nextNum).padStart(3, '0')}`;
};

exports.createSale = async (req, res) => {
  try {
    const qty = toNum(req.body.quantity, 0);
    const unitPrice = toNum(req.body.unitPrice, 0);
    const computedAmount =
      req.body.amount !== undefined && req.body.amount !== ''
        ? toNum(req.body.amount, 0)
        : round2(qty * unitPrice);

    const rawCustomerId = req.body.customerId;
    const validCustomerId =
      rawCustomerId && mongoose.Types.ObjectId.isValid(String(rawCustomerId))
        ? String(rawCustomerId)
        : undefined;

    const payload = {
      invoice: req.body.invoice ? String(req.body.invoice).trim() : undefined,
      customer: String(req.body.customer || '').trim(),
      customerId: validCustomerId,
      quantity: qty,
      unitPrice,
      amount: computedAmount,
      amountPaid:
        req.body.amountPaid !== undefined && req.body.amountPaid !== ''
          ? toNum(req.body.amountPaid, 0)
          : undefined,
      method: normalizeMethod(req.body.method) || 'Cash',
      items: req.body.items ? String(req.body.items).trim() : 'Avocado Stock',
      note: req.body.note !== undefined ? String(req.body.note).trim() : '',
      status: ALLOWED_STATUSES.includes(req.body.status) ? req.body.status : 'Paid',
    };

    const { error, value } = createSaleSchema.validate(payload, {
      allowUnknown: true,
      stripUnknown: true,
    });
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const invoiceNumber = value.invoice || (await generateNextInvoice());
    const existingInvoice = await Sale.findOne({ invoice: invoiceNumber });
    if (existingInvoice) {
      return res.status(409).json({
        success: false,
        message: 'Invoice already exists',
      });
    }

    const payment = computePaymentFields({
      amount: value.amount,
      amountPaid: value.amountPaid,
      status: value.status,
      fallbackPaid: 0,
    });

    const newSale = new Sale({
      invoice: invoiceNumber,
      customer: value.customer,
      customerId:
        value.customerId && mongoose.Types.ObjectId.isValid(String(value.customerId))
          ? value.customerId
          : null,
      quantity: value.quantity ?? payload.quantity,
      unitPrice: value.unitPrice ?? payload.unitPrice,
      amount: payment.amount,
      amountPaid: payment.amountPaid,
      remaining: payment.remaining,
      method: normalizeMethod(value.method) || 'Cash',
      items: value.items,
      note: value.note || '',
      status: payment.status,
    });

    const savedDoc = await newSale.save();

    return res.status(201).json({
      success: true,
      message: 'Sale has been created',
      result: formatSaleResponse(savedDoc, true),
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Invoice already exists',
      });
    }
    if (err?.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};

exports.getSales = async (req, res) => {
  try {
    const { method, search } = req.query;
    const filter = {};

    const normalizedFilterMethod = normalizeMethod(method);
    if (normalizedFilterMethod) {
      filter.method = normalizedFilterMethod;
    }

    if (search && String(search).trim() !== '') {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ invoice: regex }, { customer: regex }, { items: regex }];
    }

    const docs = await Sale.find(filter).sort({ createdAt: -1 });
    const formattedDocs = docs.map((doc) => formatSaleResponse(doc, true));

    const todayMogadishu = formatMogadishuDateTime(new Date()).date;
    const validSales = docs.filter((s) => s.status !== 'Cancelled');

    const totalSales = validSales.reduce((sum, s) => sum + toNum(s.amount, 0), 0);
    const totalPaid = validSales.reduce((sum, s) => {
      const p = computePaymentFields({
        amount: s.amount,
        amountPaid: s.amountPaid,
        status: s.status,
        fallbackPaid: s.status === 'Paid' ? s.amount : 0,
      });
      return sum + p.amountPaid;
    }, 0);
    const totalRemaining = validSales.reduce((sum, s) => {
      const p = computePaymentFields({
        amount: s.amount,
        amountPaid: s.amountPaid,
        status: s.status,
        fallbackPaid: s.status === 'Paid' ? s.amount : 0,
      });
      return sum + p.remaining;
    }, 0);

    const todaySales = validSales
      .filter((s) => formatMogadishuDateTime(s.createdAt).date === todayMogadishu)
      .reduce((sum, s) => sum + toNum(s.amount, 0), 0);

    return res.status(200).json({
      success: true,
      message: 'Sales fetched successfully',
      stats: {
        totalSales,
        totalPaid,
        totalRemaining,
        todaySales,
        invoicesCount: docs.length,
      },
      data: formattedDocs,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error fetching Sales',
    });
  }
};

exports.getSaleById = async (req, res) => {
  const docId = String(req.params.id || '').trim();
  if (!mongoose.Types.ObjectId.isValid(docId)) {
    return res.status(400).json({ success: false, message: 'Invalid sale ID' });
  }

  try {
    const doc = await Sale.findById(docId);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Sale not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Sale fetched successfully',
      data: formatSaleResponse(doc, true),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error fetching Sale',
    });
  }
};

exports.updateSale = async (req, res) => {
  const docId = String(req.params.id || '').trim();

  if (!mongoose.Types.ObjectId.isValid(docId)) {
    return res.status(400).json({ success: false, message: 'Invalid sale ID' });
  }

  try {
    const body = { ...req.body };

    if (body.method !== undefined) {
      body.method = normalizeMethod(body.method);
    }

    if (body.customerId === '' || body.customerId === undefined) {
      body.customerId = null;
    }

    const { error, value } = updateSaleSchema.validate(body, {
      allowUnknown: true,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const existing = await Sale.findById(docId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Sale not found',
      });
    }

    if (value.customer !== undefined) {
      existing.customer = String(value.customer).trim();
    }

    if (value.customerId !== undefined) {
      existing.customerId =
        value.customerId && mongoose.Types.ObjectId.isValid(String(value.customerId))
          ? value.customerId
          : null;
    }

    if (value.quantity !== undefined) {
      existing.quantity = toNum(value.quantity, existing.quantity);
    }

    if (value.unitPrice !== undefined) {
      existing.unitPrice = toNum(value.unitPrice, existing.unitPrice);
    }

    if (value.quantity !== undefined || value.unitPrice !== undefined) {
      existing.amount = round2(toNum(existing.quantity) * toNum(existing.unitPrice));
    } else if (value.amount !== undefined) {
      existing.amount = round2(value.amount);
    }

    if (value.method !== undefined) {
      existing.method = normalizeMethod(value.method) || 'Cash';
    }

    if (value.items !== undefined) {
      existing.items = String(value.items).trim();
    }

    if (value.note !== undefined) {
      existing.note = String(value.note || '').trim();
    }

    const nextStatus =
      value.status !== undefined && ALLOWED_STATUSES.includes(value.status)
        ? value.status
        : existing.status;

    const payment = computePaymentFields({
      amount: existing.amount,
      amountPaid:
        value.amountPaid !== undefined ? value.amountPaid : existing.amountPaid,
      status: nextStatus,
      fallbackPaid: nextStatus === 'Paid' ? existing.amount : existing.amountPaid,
    });

    existing.amount = payment.amount;
    existing.amountPaid = payment.amountPaid;
    existing.remaining = payment.remaining;
    existing.status = payment.status;

    const updatedDoc = await existing.save();

    return res.status(200).json({
      success: true,
      message: 'Sale updated successfully',
      result: formatSaleResponse(updatedDoc, false),
    });
  } catch (err) {
    if (err?.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error updating Sale',
    });
  }
};

exports.deleteSale = async (req, res) => {
  const docId = String(req.params.id || '').trim();
  if (!mongoose.Types.ObjectId.isValid(docId)) {
    return res.status(400).json({ success: false, message: 'Invalid sale ID' });
  }

  try {
    const result = await Sale.findByIdAndDelete(docId);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Sale not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Sale deleted successfully',
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error deleting Sale',
    });
  }
};