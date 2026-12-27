const Category = require('../models/categoryModel');
const {
  createCategorySchema,
  updateCategorySchema,
} = require('../middlewares/validator');

const AVOCADO_IMAGE_URL =
  'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=400&q=80';

// Helper: Format date/time for Somalia timezone (Africa/Mogadishu)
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

const formatCategoryResponse = (doc, includeCreated = true) => {
  const created = formatMogadishuDateTime(doc.createdAt);
  const updated = formatMogadishuDateTime(doc.updatedAt);

  const base = {
    _id: doc._id,
    name: doc.name,
    items: doc.items,
    image: doc.image || AVOCADO_IMAGE_URL,
    status: doc.status,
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

exports.createCategory = async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const items =
      req.body.items !== undefined && req.body.items !== ''
        ? Math.max(0, Number(req.body.items))
        : 0;
    const rawImage = String(req.body.image || '').trim();
    const image = rawImage || AVOCADO_IMAGE_URL;
    const status = req.body.status || 'Active';

    const { error } = createCategorySchema.validate({
      name,
      items,
      image,
      status,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const existing = await Category.findOne({
      name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Category already exists',
      });
    }

    const newDoc = new Category({
      name,
      items,
      image,
      status,
    });

    const savedDoc = await newDoc.save();

    return res.status(201).json({
      success: true,
      message: 'Category has been created',
      result: formatCategoryResponse(savedDoc, true),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};

exports.getCategories = async (req, res) => {
  try {
    const docs = await Category.find().sort({ createdAt: -1 });
    const formattedDocs = docs.map((doc) => formatCategoryResponse(doc, true));

    return res.status(200).json({
      success: true,
      message: 'Categories fetched successfully',
      data: formattedDocs,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error fetching Categories',
    });
  }
};

exports.updateCategory = async (req, res) => {
  const docId = req.params.id;

  try {
    const { error } = updateCategorySchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const existing = await Category.findById(docId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    const { name, items, image, status } = req.body;

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      const duplicate = await Category.findOne({
        name: new RegExp(
          `^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
          'i'
        ),
        _id: { $ne: docId },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: 'Category already exists',
        });
      }
      existing.name = trimmedName;
    }

    if (items !== undefined) {
      existing.items = Math.max(0, Number(items));
    }

    if (image !== undefined) {
      const trimmedImage = String(image || '').trim();
      existing.image = trimmedImage || AVOCADO_IMAGE_URL;
    }

    if (status !== undefined) {
      existing.status = status;
    }

    const updatedDoc = await existing.save();

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      result: formatCategoryResponse(updatedDoc, false),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error updating Category',
    });
  }
};

exports.deleteCategory = async (req, res) => {
  const docId = req.params.id;

  try {
    const result = await Category.findByIdAndDelete(docId);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error deleting Category',
    });
  }
};