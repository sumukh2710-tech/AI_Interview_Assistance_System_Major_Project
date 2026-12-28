const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { config } = require('../config/env');
const User = require('../models/User');
const CandidateProfile = require('../models/CandidateProfile');

function signToken(user) {
  if (!config.jwtSecret) {
    const err = new Error('JWT_SECRET is not configured in backend/.env.');
    err.statusCode = 500;
    err.code = 'CONFIG_ERROR';
    throw err;
  }
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      email: user.email,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

async function ensureProfile(userId) {
  let profile = await CandidateProfile.findOne({ userId });
  if (!profile) {
    profile = await CandidateProfile.create({ userId });
  }
  return profile;
}

async function register(req, res, next) {
  try {
    const {
      fullName,
      email,
      password,
      confirmPassword,
      phone,
      education,
      college,
      graduationYear,
      experienceLevel,
      targetRole,
      preferredDomain,
      applyingTrack,
    } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Full name, email, and password are required.',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        code: 'WEAK_PASSWORD',
        message: 'Password must be at least 6 characters long.',
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        code: 'PASSWORD_MISMATCH',
        message: 'Password and confirm password do not match.',
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        code: 'EMAIL_EXISTS',
        message: 'An account with this email already exists. Please login instead.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    // Role is ALWAYS forced to 'candidate' on public registration
    const user = await User.create({
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'candidate',
      authProvider: 'local',
      lastLoginAt: new Date(),
    });

    const profile = await CandidateProfile.create({
      userId: user._id,
      phone: phone || '',
      education: education || '',
      college: college || '',
      graduationYear: graduationYear || '',
      experienceLevel: experienceLevel || 'Fresher',
      targetRole: targetRole || 'Software Developer',
      preferredDomain: preferredDomain || 'Full-Stack Development',
      applyingTrack: applyingTrack || 'Developer',
    });

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
      profile,
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Email and password are required.',
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

    if (!user || !user.passwordHash) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_DISABLED',
        message: 'Your account has been deactivated. Contact the administrator.',
      });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const profile = await ensureProfile(user._id);
    const token = signToken(user);

    return res.json({
      success: true,
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
      profile,
    });
  } catch (error) {
    return next(error);
  }
}

async function syncFirebaseUser(req, res, next) {
  try {
    const { fullName, targetRole, applyingTrack, preferredDomain, experienceLevel } = req.body;
    const user = req.user;

    if (fullName && !user.fullName) {
      user.fullName = String(fullName).trim();
    }
    user.lastLoginAt = new Date();
    await user.save();

    const profile = await ensureProfile(user._id);
    if (targetRole) profile.targetRole = targetRole;
    if (applyingTrack) profile.applyingTrack = applyingTrack;
    if (preferredDomain) profile.preferredDomain = preferredDomain;
    if (experienceLevel) profile.experienceLevel = experienceLevel;
    await profile.save();

    return res.json({
      success: true,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
      profile,
    });
  } catch (error) {
    return next(error);
  }
}

async function getMe(req, res, next) {
  try {
    const profile = await ensureProfile(req.user._id);
    return res.json({
      success: true,
      user: {
        id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        role: req.user.role,
        avatarUrl: req.user.avatarUrl,
        isActive: req.user.isActive,
      },
      profile,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateProfile(req, res, next) {
  try {
    const allowedFields = [
      'phone',
      'education',
      'college',
      'graduationYear',
      'experienceLevel',
      'targetRole',
      'preferredDomain',
      'applyingTrack',
      'skills',
    ];
    const profile = await ensureProfile(req.user._id);

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        profile[field] = req.body[field];
      }
    }
    await profile.save();

    if (req.body.fullName) {
      req.user.fullName = String(req.body.fullName).trim();
      await req.user.save();
    }

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        role: req.user.role,
        avatarUrl: req.user.avatarUrl,
      },
      profile,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login, syncFirebaseUser, getMe, updateProfile };
