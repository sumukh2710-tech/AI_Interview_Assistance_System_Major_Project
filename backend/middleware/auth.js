const jwt = require('jsonwebtoken');
const { config } = require('../config/env');
const { getFirebaseAuth } = require('../config/firebase');
const { isDatabaseConnected } = require('../config/db');
const User = require('../models/User');

function requireDatabase(req, res, next) {
  if (!isDatabaseConnected()) {
    return res.status(503).json({
      success: false,
      code: 'DB_UNAVAILABLE',
      message: 'MongoDB Atlas is not connected. Configure MONGODB_URI in backend/.env and restart the server.',
    });
  }
  return next();
}

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        code: 'AUTH_REQUIRED',
        message: 'Authentication token is required.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        code: 'AUTH_REQUIRED',
        message: 'Authentication token is missing.',
      });
    }

    let user = null;
    const firebaseAuth = getFirebaseAuth();

    // 1. Try Firebase ID Token verification first when configured
    if (firebaseAuth) {
      try {
        const decoded = await firebaseAuth.verifyIdToken(token);
        user = await User.findOne({
          $or: [{ firebaseUid: decoded.uid }, { email: (decoded.email || '').toLowerCase() }],
        });

        if (!user && decoded.email) {
          user = await User.create({
            firebaseUid: decoded.uid,
            fullName: decoded.name || decoded.email.split('@')[0],
            email: decoded.email.toLowerCase(),
            role: 'candidate', // Never grant admin automatically
            authProvider: 'firebase',
            avatarUrl: decoded.picture || '',
            lastLoginAt: new Date(),
          });
        } else if (user && !user.firebaseUid) {
          user.firebaseUid = decoded.uid;
          user.lastLoginAt = new Date();
          await user.save();
        }
      } catch (_fbErr) {
        // Fall through to local JWT verification if token wasn't a Firebase ID token
      }
    }

    // 2. Try backend-signed JWT token
    if (!user && config.jwtSecret) {
      try {
        const payload = jwt.verify(token, config.jwtSecret);
        user = await User.findById(payload.sub);
      } catch (_jwtErr) {
        return res.status(401).json({
          success: false,
          code: 'INVALID_TOKEN',
          message: 'Your session token is invalid or expired. Please sign in again.',
        });
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_TOKEN',
        message: 'Invalid or unrecognized authentication token.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_DISABLED',
        message: 'Your account has been deactivated by an administrator.',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        code: 'AUTH_REQUIRED',
        message: 'Authentication required.',
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'You do not have permission to access this resource.',
      });
    }
    return next();
  };
}

module.exports = { requireDatabase, authenticate, requireRole };
