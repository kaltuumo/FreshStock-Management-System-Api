const mongoose = require('mongoose');
const StockAdjustment = require('../models/stockAdjustmentModel');
const {
  createStockAdjustmentSchema,
  updateStockAdjustmentSchema,
} = require('../middlewares/validator');

// Helper: Format date/time for Somalia timezone (Africa/Mogadishu)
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

const formatAdjustmentResponse = (doc, includeCreated = true) => {
  const created = formatMogadishuDateTime(doc.createdAt);
  const updated = formatMogadishuDateTime(doc.updatedAt);

  const base = {
    _id: doc._id,
    product: doc.product,
    type: doc.type,
    qty: Number(doc.qty || 0),
    reason: doc.reason,
    date: doc.date || created.displayDate,
    note: doc.note,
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

exports.createAdjustment = async (req, res) => {
  try {
    const rawQty = Math.abs(Number(req.body.qty));
    const type = req.body.type;

    if (!rawQty || Number.isNaN(rawQty)) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be a number greater than 0',
      });
    }

    const signedQty = type === 'Increase' ? rawQty : -rawQty;

    const payload = {
      product: String(req.body.product || '').trim(),
      type,
      qty: signedQty,
      reason: req.body.reason ? String(req.body.reason).trim() : 'Stock count',
      date: req.body.date
        ? String(req.body.date).trim()
        : formatMogadishuDateTime(new Date()).displayDate,
      note: req.body.note !== undefined ? String(req.body.note).trim() : '',
    };

    const { error, value } = createStockAdjustmentSchema.validate(payload);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const newDoc = new StockAdjustment({
      product: value.product,
      type: value.type,
      qty: value.qty,
      reason: value.reason,
      date: value.date,
      note: value.note || '',
    });

    const savedDoc = await newDoc.save();

    return res.status(201).json({
      success: true,
      message: 'Stock adjustment has been created',
      result: formatAdjustmentResponse(savedDoc, true),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};

exports.getAdjustments = async (req, res) => {
  try {
    const { type, search } = req.query;
    const filter = {};

    if (type && ['Increase', 'Decrease'].includes(type)) {
      filter.type = type;
    }

    if (search && String(search).trim() !== '') {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ product: regex }, { reason: regex }];
    }

    const docs = await StockAdjustment.find(filter).sort({ createdAt: -1 });
    const formattedDocs = docs.map((doc) => formatAdjustmentResponse(doc, true));

    const increased = docs.filter((a) => a.type === 'Increase').length;
    const decreased = docs.filter((a) => a.type === 'Decrease').length;

    return res.status(200).json({
      success: true,
      message: 'Stock adjustments fetched successfully',
      stats: {
        total: docs.length,
        increased,
        decreased,
      },
      data: formattedDocs,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error fetching stock adjustments',
    });
  }
};

exports.getAdjustmentById = async (req, res) => {
  const docId = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(docId)) {
    return res.status(400).json({ success: false, message: 'Invalid adjustment ID' });
  }

  try {
    const doc = await StockAdjustment.findById(docId);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Stock adjustment not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Stock adjustment fetched successfully',
      data: formatAdjustmentResponse(doc, true),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error fetching stock adjustment',
    });
  }
};

exports.updateAdjustment = async (req, res) => {
  const docId = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(docId)) {
    return res.status(400).json({ success: false, message: 'Invalid adjustment ID' });
  }

  try {
    const { error, value } = updateStockAdjustmentSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const existing = await StockAdjustment.findById(docId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Stock adjustment not found',
      });
    }

    if (value.product !== undefined) existing.product = value.product;
    if (value.type !== undefined) existing.type = value.type;
    if (value.reason !== undefined) existing.reason = value.reason;
    if (value.date !== undefined) existing.date = value.date;
    if (value.note !== undefined) existing.note = value.note || '';

    if (value.qty !== undefined) {
      const absQty = Math.abs(Number(value.qty));
      const finalType = value.type || existing.type;
      existing.qty = finalType === 'Increase' ? absQty : -absQty;
    } else if (value.type !== undefined) {
      const absQty = Math.abs(Number(existing.qty));
      existing.qty = value.type === 'Increase' ? absQty : -absQty;
    }

    const updatedDoc = await existing.save();

    return res.status(200).json({
      success: true,
      message: 'Stock adjustment updated successfully',
      result: formatAdjustmentResponse(updatedDoc, false),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error updating stock adjustment',
    });
  }
};

exports.deleteAdjustment = async (req, res) => {
  const docId = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(docId)) {
    return res.status(400).json({ success: false, message: 'Invalid adjustment ID' });
  }

  try {
    const result = await StockAdjustment.findByIdAndDelete(docId);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Stock adjustment not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Stock adjustment deleted successfully',
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error deleting stock adjustment',
    });
  }
};