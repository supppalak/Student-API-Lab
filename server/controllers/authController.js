import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { issueTokens, verifyRefreshToken } from '../utils/tokens.js';

function authResponse(user) {
  return {
    success: true,
    user: { id: user.id, name: user.name, email: user.email },
    ...issueTokens(user.id),
  };
}

export async function register(req, res, next) {
  try {
    const email = req.body.email.toLowerCase();
    if (await User.exists({ email })) {
      return res.status(409).json({ success: false, message: 'Email is already registered' });
    }

    const user = await User.create({
      name: req.body.name,
      email,
      passwordHash: req.body.password,
    });
    return res.status(201).json(authResponse(user));
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    return res.json(authResponse(user));
  } catch (error) {
    return next(error);
  }
}

export async function refresh(req, res, next) {
  try {
    const token = req.body.refreshToken || req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) return res.status(401).json({ success: false, message: 'Refresh token required' });

    const payload = verifyRefreshToken(token);
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ success: false, message: 'User no longer exists' });
    return res.json(authResponse(user));
  } catch {
    return res.status(401).json({ success: false, message: 'Refresh token is invalid or expired' });
  }
}
