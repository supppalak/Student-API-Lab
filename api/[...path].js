import { createApp } from '../server/app.js';
import { connectDatabase } from '../server/config/database.js';

async function ensureDatabase(_req, _res, next) {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    next(error);
  }
}

export default createApp({ databaseReady: ensureDatabase });
