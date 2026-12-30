const bcrypt = require('bcryptjs');
const User = require('../models/usersModels');
const { createUserSchema, updateUserSchema } = require('../middlewares/validator');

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

const formatUserResponse = (doc, includeCreated = true) => {
  const created = formatMogadishuDateTime(doc.createdAt);
  const updated = formatMogadishuDateTime(doc.updatedAt);

  const base = {
    _id: doc._id,
    fullname: doc.fullname,
    email: doc.email,
    phone: doc.phone,
    avatar: doc.avatar || '',
    role: doc.role,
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

exports.createUser = async (req, res) => {
  try {
    const fullname = String(req.body.fullname || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const phone = req.body.phone !== undefined ? String(req.body.phone).trim() : undefined;
    const avatar =
      req.body.avatar !== undefined
        ? String(req.body.avatar).trim()
        : req.body.avatarUrl !== undefined
          ? String(req.body.avatarUrl).trim()
          : '';
    const role = req.body.role !== undefined ? String(req.body.role).trim() : undefined;
    const status = req.body.status || 'Active';

    const { error } = createUserSchema.validate({
      fullname,
      email,
      password,
      phone,
      avatar,
      role,
      status,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists',
      });
    }

    const newDoc = new User({
      fullname,
      email,
      password,
      phone,
      avatar,
      role,
      status,
    });

    const savedDoc = await newDoc.save();

    return res.status(201).json({
      success: true,
      message: 'User has been created',
      result: formatUserResponse(savedDoc, true),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const docs = await User.find().sort({ createdAt: -1 });
    const formattedDocs = docs.map((doc) => formatUserResponse(doc, true));

    return res.status(200).json({
      success: true,
      message: 'Users fetched successfully',
      data: formattedDocs,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error fetching Users',
    });
  }
};

exports.updateUser = async (req, res) => {
  const docId = req.params.id;

  try {
    const normalizedBody = { ...req.body };
    if (normalizedBody.avatar === undefined && normalizedBody.avatarUrl !== undefined) {
      normalizedBody.avatar = normalizedBody.avatarUrl;
    }
    delete normalizedBody.avatarUrl;

    const { error } = updateUserSchema.validate(normalizedBody);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const existing = await User.findById(docId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const { fullname, email, password, phone, avatar, role, status } = normalizedBody;

    if (fullname !== undefined) {
      existing.fullname = String(fullname).trim();
    }

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      const duplicate = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: docId },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: 'Email already exists',
        });
      }
      existing.email = normalizedEmail;
    }

    if (password !== undefined && String(password).trim() !== '') {
      existing.password = String(password);
    }

    if (phone !== undefined) {
      existing.phone = String(phone).trim();
    }

    if (avatar !== undefined) {
      existing.avatar = String(avatar || '').trim();
    }

    if (role !== undefined) {
      existing.role = String(role).trim();
    }

    if (status !== undefined) {
      existing.status = status;
    }

    const updatedDoc = await existing.save();

    return res.status(200).json({
      success: true,
      message: 'User updated successfully',
      result: formatUserResponse(updatedDoc, false),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error updating User',
    });
  }
};

exports.deleteUser = async (req, res) => {
  const docId = req.params.id;

  try {
    const result = await User.findByIdAndDelete(docId);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Error deleting User',
    });
  }
};

exports.loginUser = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    console.log('LOGIN DEBUG:', {
      email,
      userFound: Boolean(user),
      userId: user?._id,
      status: user?.status,
      hashStart: user?.password?.slice(0, 7),
    });

    if (user.status && user.status !== 'Active') {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    console.log('IS MATCH:', isMatch);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      user: formatUserResponse(user, true),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};