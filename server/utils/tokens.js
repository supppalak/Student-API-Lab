import jwt from 'jsonwebtoken';

const accessSecret = () => process.env.JWT_SECRET || 'development-only-access-secret';
const refreshSecret = () =>
  process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET || 'development-only-refresh-secret';

export function issueTokens(userId) {
  return {
    token: jwt.sign({ sub: userId, type: 'access' }, accessSecret(), { expiresIn: '7d' }),
    refreshToken: jwt.sign({ sub: userId, type: 'refresh' }, refreshSecret(), {
      expiresIn: '30d',
    }),
  };
}

export function verifyAccessToken(token) {
  const payload = jwt.verify(token, accessSecret());
  if (payload.type !== 'access') throw new Error('Invalid token type');
  return payload;
}

export function verifyRefreshToken(token) {
  const payload = jwt.verify(token, refreshSecret());
  if (payload.type !== 'refresh') throw new Error('Invalid token type');
  return payload;
}
