const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { sendMail } = require('../utils/mailer');
const { logSecurityEvent } = require('../utils/logger');

// Helper: generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      logSecurityEvent('REGISTER_FAILED_DUPLICATE_EMAIL', { email: normalizedEmail, ip: req.ip });
      return res.status(400).json({
        success: false,
        error: 'Registration failed. Please check your credentials and try again.',
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user (role is always 'customer' — never from req.body)
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone ? phone.trim() : undefined,
    });

    logSecurityEvent('USER_REGISTERED', { userId: user.publicId, email: normalizedEmail });

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      data: {
        publicId: user.publicId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user & get token
// @route   POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      logSecurityEvent('LOGIN_FAILED_INVALID_USER', { email: normalizedEmail, ip: req.ip });
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
      });
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      logSecurityEvent('LOGIN_FAILED_WRONG_PASSWORD', { email: normalizedEmail, ip: req.ip });
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
      });
    }

    logSecurityEvent('USER_LOGGED_IN', { userId: user.publicId, email: normalizedEmail });

    // Generate token
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      data: {
        publicId: user.publicId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged-in user
// @route   GET /api/auth/me
exports.getMe = async (req, res) => {
  // Return safe representation without MongoDB _id or __v
  res.status(200).json({
    success: true,
    data: {
      publicId: req.user.publicId,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone,
      role: req.user.role,
    },
  });
};

// @desc    Update current logged-in user profile
// @route   PUT /api/auth/profile
exports.updateProfile = async (req, res, next) => {
  try {
    const ALLOWED_UPDATES = ['name', 'phone'];
    const updates = {};

    Object.keys(req.body).forEach((key) => {
      if (ALLOWED_UPDATES.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    logSecurityEvent('USER_PROFILE_UPDATED', { userId: user.publicId });

    res.status(200).json({
      success: true,
      data: {
        publicId: user.publicId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// @desc    Request a password reset email
// @route   POST /api/auth/forgot-password
// Always answers 200 with the same message so the endpoint cannot be used to discover registered emails.
exports.forgotPassword = async (req, res, next) => {
  const genericResponse = {
    success: true,
    message: 'If an account exists for that email, a reset link has been sent.',
  };

  try {
    const email = req.body.email.toLowerCase().trim();
    const user = await User.findOne({ email });

    if (!user) {
      logSecurityEvent('PASSWORD_RESET_UNKNOWN_EMAIL', { email, ip: req.ip });
      return res.status(200).json(genericResponse);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = hashToken(rawToken);
    user.resetPasswordExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await user.save({ validateBeforeSave: false });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password/${rawToken}`;

    try {
      await sendMail({
        to: user.email,
        subject: 'Recuperación de contraseña — BarberShop',
        text: `Hola ${user.name},

Usa este enlace para crear una nueva contraseña (válido por 1 hora):
${resetUrl}

Si no solicitaste este cambio, ignora este mensaje.`,
      });
    } catch (mailError) {
      // Don't leave a usable token behind if the email never went out
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save({ validateBeforeSave: false });
      logSecurityEvent('PASSWORD_RESET_EMAIL_FAILED', { userId: user.publicId, error: mailError.message });
      return next(mailError);
    }

    logSecurityEvent('PASSWORD_RESET_REQUESTED', { userId: user.publicId, ip: req.ip });
    res.status(200).json(genericResponse);
  } catch (error) {
    next(error);
  }
};

// @desc    Set a new password using a reset token
// @route   PUT /api/auth/reset-password/:token
exports.resetPassword = async (req, res, next) => {
  try {
    const user = await User.findOne({
      resetPasswordToken: hashToken(req.params.token),
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      logSecurityEvent('PASSWORD_RESET_INVALID_TOKEN', { ip: req.ip });
      return res.status(400).json({
        success: false,
        error: 'Reset link is invalid or has expired',
      });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(req.body.password, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    logSecurityEvent('PASSWORD_RESET_COMPLETED', { userId: user.publicId, ip: req.ip });
    res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};
