import express from 'express';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import OtpRecord from '../models/OtpRecord.js';
import User from '../models/User.js';
import { requireAuth, JWT_SECRET } from '../middleware/authMiddleware.js';
import { isDbConnected } from '../config/db.js';

const router = express.Router();

// In-memory fallback store when MongoDB is offline
const memoryOtpStore = new Map();

function normalizeIdentifier(identifier = '', channel = 'email') {
  const raw = String(identifier).trim();
  if (channel === 'email') {
    return raw.toLowerCase();
  }
  return raw.replace(/\s+/g, '');
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
}

/**
 * POST /api/auth/send-otp
 * Generates a dynamic 6-digit OTP, stores its SHA-256 hash with 5-minute TTL,
 * and delivers via Nodemailer (Email) or Fast2SMS (Mobile) if configured,
 * otherwise returns deliveryMode: "demo" with demoOtp for seamless testing.
 */
router.post('/send-otp', async (req, res) => {
  try {
    const { identifier, channel = 'email', name = '' } = req.body || {};

    if (!identifier || !String(identifier).trim()) {
      return res.status(400).json({
        success: false,
        error: channel === 'mobile' ? 'Mobile number is required.' : 'Email address is required.'
      });
    }

    const normalizedId = normalizeIdentifier(identifier, channel);
    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    // Upsert into MongoDB or in-memory store
    if (isDbConnected()) {
      await OtpRecord.findOneAndUpdate(
        { identifier: normalizedId },
        { identifier: normalizedId, otpHash, attempts: 0, expiresAt },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    } else {
      memoryOtpStore.set(normalizedId, {
        identifier: normalizedId,
        otpHash,
        attempts: 0,
        expiresAt
      });
    }

    let deliveryMode = 'demo';

    // Attempt live Email delivery via Nodemailer
    if (channel === 'email' && process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }
        });

        await transporter.sendMail({
          from: `"ITF SmartBoard Studio" <${process.env.SMTP_USER}>`,
          to: normalizedId,
          subject: `Your ITF SmartBoard Verification Code: ${otp}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #0B1120; color: #F8FAFC; border-radius: 16px; border: 1px solid #334155;">
              <h2 style="margin: 0 0 8px; color: #818CF8;">ITF SmartBoard Studio</h2>
              <p style="margin: 0 0 18px; color: #94A3B8; font-size: 14px;">
                Hello ${name ? String(name).trim() : 'Educator'}, use this one-time verification code to sign in:
              </p>
              <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; text-align: center; padding: 16px; background: #151E32; border-radius: 12px; border: 1px solid #4F46E5; color: #FFFFFF;">
                ${otp}
              </div>
              <p style="margin: 18px 0 0; color: #64748B; font-size: 12px;">
                This code expires in 5 minutes. Do not share it with anyone.
              </p>
            </div>
          `
        });

        deliveryMode = 'live';
        console.log(`[Auth OTP] Live email OTP sent to ${normalizedId}`);
      } catch (mailErr) {
        console.warn('[Auth OTP] Nodemailer failed, falling back to demo delivery:', mailErr.message);
      }
    }

    // Attempt live Mobile SMS delivery via Fast2SMS
    if (channel === 'mobile' && process.env.FAST2SMS_API_KEY) {
      try {
        const digits10 = normalizedId.replace(/\D/g, '').slice(-10);
        const smsRes = await fetch('https://www.fast2sms.com/dev/bulkV2', {
          method: 'POST',
          headers: {
            authorization: process.env.FAST2SMS_API_KEY,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            variables_values: otp,
            route: 'otp',
            numbers: digits10
          })
        });
        const smsJson = await smsRes.json().catch(() => null);
        if (smsRes.ok && smsJson?.return) {
          deliveryMode = 'live';
          console.log(`[Auth OTP] Live Fast2SMS OTP sent to ${digits10}`);
        } else {
          console.warn('[Auth OTP] Fast2SMS failed, falling back to demo delivery:', smsJson?.message || smsRes.status);
        }
      } catch (smsErr) {
        console.warn('[Auth OTP] Fast2SMS request failed, falling back to demo delivery:', smsErr.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
      expiresIn: 300,
      deliveryMode,
      ...(deliveryMode === 'demo' ? { demoOtp: otp } : {})
    });
  } catch (err) {
    console.error('[Auth OTP] send-otp error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to generate OTP. Please try again.'
    });
  }
});

/**
 * POST /api/auth/verify-otp
 * Verifies the 6-digit OTP against the SHA-256 hash, enforces max 3 wrong attempts,
 * deletes the one-time record on success, and returns the authenticated user object.
 */
router.post('/verify-otp', async (req, res) => {
  try {
    const { identifier, otp, name = '', channel = 'email' } = req.body || {};

    if (!identifier || !otp) {
      return res.status(400).json({
        success: false,
        error: 'Identifier and 6-digit OTP are required.'
      });
    }

    const normalizedId = normalizeIdentifier(identifier, channel);
    const submittedOtp = String(otp).trim();

    if (!/^\d{6}$/.test(submittedOtp)) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid 6-digit numeric OTP.'
      });
    }

    let record = null;
    if (isDbConnected()) {
      record = await OtpRecord.findOne({ identifier: normalizedId });
    } else {
      record = memoryOtpStore.get(normalizedId) || null;
    }

    if (!record) {
      return res.status(400).json({
        success: false,
        error: 'OTP not found or expired. Please request a new OTP.'
      });
    }

    if (new Date(record.expiresAt).getTime() <= Date.now()) {
      if (isDbConnected()) {
        await OtpRecord.deleteOne({ _id: record._id }).catch(() => {});
      } else {
        memoryOtpStore.delete(normalizedId);
      }
      return res.status(400).json({
        success: false,
        error: 'OTP has expired. Please request a new OTP.'
      });
    }

    if ((record.attempts || 0) >= 3) {
      return res.status(429).json({
        success: false,
        error: 'Too Many Attempts — please request a new OTP.'
      });
    }

    const submittedHash = hashOtp(submittedOtp);
    if (submittedHash !== record.otpHash) {
      const nextAttempts = (record.attempts || 0) + 1;
      if (isDbConnected()) {
        await OtpRecord.updateOne({ _id: record._id }, { $set: { attempts: nextAttempts } });
      } else {
        record.attempts = nextAttempts;
        memoryOtpStore.set(normalizedId, record);
      }

      if (nextAttempts >= 3) {
        return res.status(429).json({
          success: false,
          error: 'Too Many Attempts — please request a new OTP.'
        });
      }

      return res.status(400).json({
        success: false,
        error: `Invalid OTP. ${3 - nextAttempts} attempt(s) remaining.`
      });
    }

    // Valid OTP — delete record immediately (one-time use)
    if (isDbConnected()) {
      await OtpRecord.deleteOne({ _id: record._id });
    } else {
      memoryOtpStore.delete(normalizedId);
    }

    const cleanName = String(name).trim()
      || (channel === 'email' ? normalizedId.split('@')[0] : `Educator ${normalizedId.slice(-4)}`);

    const user = {
      id: `usr-${channel}-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`,
      name: cleanName,
      email: channel === 'email' ? normalizedId : '',
      phone: channel === 'mobile' ? normalizedId : '',
      provider: channel === 'mobile' ? 'Mobile' : 'Email',
      avatar: '',
      createdAt: new Date().toISOString()
    };

    return res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
      user
    });
  } catch (err) {
    console.error('[Auth OTP] verify-otp error:', err);
    return res.status(500).json({
      success: false,
      error: 'OTP verification failed. Please try again.'
    });
  }
});

function normalizeMobile(raw = '') {
  // Strip spaces, dashes, parentheses
  let cleaned = String(raw).trim().replace(/[\s\-()]/g, '');
  // Remove any leading zeros
  cleaned = cleaned.replace(/^0+/, '');
  // If no leading '+', assume Indian number and prepend +91 when 10 digits
  if (!cleaned.startsWith('+')) {
    if (/^\d{10}$/.test(cleaned)) {
      cleaned = '+91' + cleaned;
    }
  }
  // Ensure it starts with '+' and contains only digits thereafter (10-15 digits total)
  if (!/^\+\d{10,15}$/.test(cleaned)) {
    // Return as‑is; validation will reject invalid formats later
    return cleaned;
  }
  return cleaned;
}

function signUserToken(user) {
  return jwt.sign(
    { id: String(user._id), userNumber: user.userNumber, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

/**
 * POST /api/auth/register
 */
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    const cleanName = String(name || '').trim();
    if (cleanName.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Valid email address is required.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists. Please log in.'
      });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    let user = null;
    let nextNumber = (await User.countDocuments()) + 1;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        user = await User.create({
          userNumber: nextNumber + attempt,
          name: cleanName,
          email: cleanEmail,
          passwordHash,
          provider: 'local'
        });
        break;
      } catch (createErr) {
        if (createErr?.code === 11000 && createErr?.keyPattern?.userNumber && attempt < 4) {
          continue;
        }
        throw createErr;
      }
    }

    const token = signUserToken(user);
    return res.status(201).json({
      token,
      user: {
        id: String(user._id),
        userNumber: user.userNumber,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        provider: 'local'
      }
    });
  } catch (err) {
    console.error('[Auth] register error:', err);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

/**
 * POST /api/auth/login
 */
router.post('/login', async (req, res) => {
  try {
    const { email, identifier, password } = req.body || {};
    const cleanEmail = String(email || identifier || '').trim().toLowerCase();
    if (!cleanEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user || !user.passwordHash) {
      return res.status(401).json({
        error: 'Invalid credentials. Please check your email and password.'
      });
    }

    const isMatch = await bcrypt.compare(String(password), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        error: 'Invalid credentials. Please check your email and password.'
      });
    }

    const token = signUserToken(user);
    return res.status(200).json({
      token,
      user: {
        id: String(user._id),
        userNumber: user.userNumber,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        provider: user.provider
      }
    });
  } catch (err) {
    console.error('[Auth] login error:', err);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

/**
 * POST /api/auth/google (Disabled)
 */
router.post('/google', (_req, res) => {
  return res.status(403).json({
    error: 'Google sign-in is disabled. Please sign up or log in with your email and password.'
  });
});

/**
 * GET /api/auth/me
 */
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ error: 'User account not found.' });
    }
    return res.status(200).json({
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        provider: user.provider
      }
    });
  } catch (err) {
    console.error('[Auth] me error:', err);
    return res.status(500).json({ error: 'Failed to verify session.' });
  }
});

export default router;
