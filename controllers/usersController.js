const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const User = require('../models/usersModels');

const {
  createUserSchema,
  updateUserSchema,
} = require('../middlewares/validator');

// ================= DELETE LOCAL AVATAR =================

const deleteAvatarFile = (avatar) => {
  if (
    !avatar ||
    typeof avatar !== 'string' ||
    !avatar.startsWith('/uploads/avatars/')
  ) {
    return;
  }

  const filePath = path.join(
    __dirname,
    '..',
    avatar.replace(/^\/+/, '')
  );

  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

// ================= CLEANUP UPLOADED FILE =================

const cleanupUploadedFile = (file) => {
  if (file && file.path && fs.existsSync(file.path)) {
    fs.unlinkSync(file.path);
  }
};

// ================= FORMAT DATE AND TIME =================

const formatMogadishuDateTime = (dateValue) => {
  if (!dateValue) {
    return { date: null, time: null };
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

// ================= FORMAT USER RESPONSE =================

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

// ================= CREATE USER =================

exports.createUser = async (req, res) => {
  try {
    // Vercel ma kaydin karo file local disk ahaan.
    // URL avatar ah isticmaal ilaa Cloudinary lagu xiro.
    if (req.file && process.env.VERCEL) {
      return res.status(400).json({
        success: false,
        message: 'On Vercel, use an avatar image URL. File uploads require Cloudinary storage.',
      });
    }

    const { error, value } = createUserSchema.validate(req.body);

    if (error) {
      cleanupUploadedFile(req.file);

      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const normalizedEmail = value.email.toLowerCase().trim();

    const existingEmail = await User.findOne({
      email: normalizedEmail,
    });

    if (existingEmail) {
      cleanupUploadedFile(req.file);

      return res.status(409).json({
        success: false,
        message: 'Email already exists',
      });
    }

    // File upload ayaa mudnaan leh.
    // Haddii file uusan jirin, isticmaal avatar URL.
    const avatar = req.file
      ? `/uploads/avatars/${req.file.filename}`
      : (value.avatar || '');

    const newUser = new User({
      fullname: value.fullname,
      email: normalizedEmail,
      password: value.password,
      phone: value.phone,
      avatar,
      role: value.role,
      status: value.status,
    });

    const savedUser = await newUser.save();

    return res.status(201).json({
      success: true,
      message: 'User has been created',
      result: formatUserResponse(savedUser, true),
    });

  } catch (err) {
    console.error('CREATE USER ERROR:', err);

    cleanupUploadedFile(req.file);

    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};

// ================= GET USERS =================

exports.getUsers = async (req, res) => {
  try {
    const docs = await User.find().sort({
      createdAt: -1,
    });

    const formattedDocs = docs.map((doc) =>
      formatUserResponse(doc, true)
    );

    return res.status(200).json({
      success: true,
      message: 'Users fetched successfully',
      data: formattedDocs,
    });

  } catch (err) {
    console.error('GET USERS ERROR:', err);

    return res.status(500).json({
      success: false,
      message: 'Error fetching Users',
    });
  }
};

// ================= UPDATE USER =================

exports.updateUser = async (req, res) => {
  try {
    if (req.file && process.env.VERCEL) {
      return res.status(400).json({
        success: false,
        message: 'On Vercel, use an avatar image URL. File uploads require Cloudinary storage.',
      });
    }

    const { error, value } = updateUserSchema.validate(req.body);

    if (error) {
      cleanupUploadedFile(req.file);

      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const docId = req.params.id;

    const existing = await User.findById(docId);

    if (!existing) {
      cleanupUploadedFile(req.file);

      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Full name
    if (value.fullname !== undefined) {
      existing.fullname = value.fullname;
    }

    // Email
    if (value.email !== undefined) {
      const normalizedEmail = value.email.trim().toLowerCase();

      const duplicate = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: docId },
      });

      if (duplicate) {
        cleanupUploadedFile(req.file);

        return res.status(409).json({
          success: false,
          message: 'Email already exists',
        });
      }

      existing.email = normalizedEmail;
    }

    // Password
    if (value.password !== undefined) {
      existing.password = value.password;
    }

    // Phone
    if (value.phone !== undefined) {
      existing.phone = value.phone;
    }

    // Role
    if (value.role !== undefined) {
      existing.role = value.role;
    }

    // Status
    if (value.status !== undefined) {
      existing.status = value.status;
    }

    // Avatar URL update
    if (value.avatar !== undefined && !req.file) {
      const oldAvatar = existing.avatar;

      existing.avatar = value.avatar || '';

      if (oldAvatar !== existing.avatar) {
        deleteAvatarFile(oldAvatar);
      }
    }

    // Avatar file update (local development)
    if (req.file) {
      const oldAvatar = existing.avatar;

      existing.avatar = `/uploads/avatars/${req.file.filename}`;

      deleteAvatarFile(oldAvatar);
    }

    const updatedUser = await existing.save();

    return res.status(200).json({
      success: true,
      message: 'User updated successfully',
      result: formatUserResponse(updatedUser, false),
    });

  } catch (err) {
    console.error('UPDATE USER ERROR:', err);

    cleanupUploadedFile(req.file);

    return res.status(500).json({
      success: false,
      message: 'Error updating User',
    });
  }
};

// ================= DELETE USER =================

exports.deleteUser = async (req, res) => {
  try {
    const result = await User.findByIdAndDelete(req.params.id);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    deleteAvatarFile(result.avatar);

    return res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });

  } catch (err) {
    console.error('DELETE USER ERROR:', err);

    return res.status(500).json({
      success: false,
      message: 'Error deleting User',
    });
  }
};

// ================= LOGIN USER =================

exports.loginUser = async (req, res) => {
  try {
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase();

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

    if (user.status && user.status !== 'Active') {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive',
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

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
    console.error('LOGIN ERROR:', err);

    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};