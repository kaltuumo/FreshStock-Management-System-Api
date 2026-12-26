const mongoose = require('mongoose');
const Sale = require('../models/salesModel');
const { createSaleSchema, updateSaleSchema } = require('../middlewares/validator');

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

  const base = {
    _id: doc._id,
    invoice: doc.invoice,
    customer: doc.customer,
    customerId: doc.customerId,
    quantity: Number(doc.quantity || 0),
    unitPrice: Number(doc.unitPrice || 0),
    amount: Number(doc.amount || 0),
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
    const qty = Number(req.body.quantity ?? 0);
    const unitPrice = Number(req.body.unitPrice ?? 0);
    const computedAmount =
      req.body.amount !== undefined && req.body.amount !== ''
        ? Number(req.body.amount)
        : qty * unitPrice;

    const payload = {
      invoice: req.body.invoice ? String(req.body.invoice).trim() : undefined,
      customer: String(req.body.customer || '').trim(),
      customerId: req.body.customerId || undefined,
      quantity: Number.isFinite(qty) ? qty : 0,
      unitPrice: Number.isFinite(unitPrice) ? unitPrice : 0,
      amount: computedAmount,
      method: req.body.method || 'Cash',
      items: req.body.items ? String(req.body.items).trim() : 'Avocado Stock',
      note: req.body.note !== undefined ? String(req.body.note).trim() : '',
      status: req.body.status || 'Paid',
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

    const newSale = new Sale({
      invoice: invoiceNumber,
      customer: value.customer,
      customerId: value.customerId || null,
      quantity: value.quantity ?? payload.quantity,
      unitPrice: value.unitPrice ?? payload.unitPrice,
      amount: value.amount,
      method: value.method,
      items: value.items,
      note: value.note || '',
      status: value.status,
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

    if (method && ['Cash', 'Mobile', 'Card'].includes(method)) {
      filter.method = method;
    }

    if (search && String(search).trim() !== '') {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ invoice: regex }, { customer: regex }, { items: regex }];
    }

    const docs = await Sale.find(filter).sort({ createdAt: -1 });
    const formattedDocs = docs.map((doc) => formatSaleResponse(doc, true));

    const todayMogadishu = formatMogadishuDateTime(new Date()).date;
    const validSales = docs.filter((s) => s.status !== 'Cancelled');

    const totalSales = validSales.reduce((sum, s) => sum + Number(s.amount || 0), 0);
    const todaySales = validSales
      .filter((s) => formatMogadishuDateTime(s.createdAt).date === todayMogadishu)
      .reduce((sum, s) => sum + Number(s.amount || 0), 0);

    return res.status(200).json({
      success: true,
      message: 'Sales fetched successfully',
      stats: {
        totalSales,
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
  const docId = req.params.id;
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
  const docId = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(docId)) {
    return res.status(400).json({ success: false, message: 'Invalid sale ID' });
  }

  try {
    const { error, value } = updateSaleSchema.validate(req.body, {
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

    if (value.customer !== undefined) existing.customer = value.customer;
    if (value.customerId !== undefined) existing.customerId = value.customerId || null;
    if (value.quantity !== undefined) existing.quantity = Number(value.quantity);
    if (value.unitPrice !== undefined) existing.unitPrice = Number(value.unitPrice);
    if (value.amount !== undefined) {
      existing.amount = Number(value.amount);
    } else if (value.quantity !== undefined && value.unitPrice !== undefined) {
      existing.amount = Number(value.quantity) * Number(value.unitPrice);
    }
    if (value.method !== undefined) existing.method = value.method;
    if (value.items !== undefined) existing.items = value.items;
    if (value.note !== undefined) existing.note = value.note || '';
    if (value.status !== undefined) existing.status = value.status;

    const updatedDoc = await existing.save();

    return res.status(200).json({
      success: true,
      message: 'Sale updated successfully',
      result: formatSaleResponse(updatedDoc, false),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error updating Sale',
    });
  }
};

exports.deleteSale = async (req, res) => {
  const docId = req.params.id;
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