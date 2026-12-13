import 'dotenv/config';
import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';

const port = Number(process.env.PORT) || 3001;

try {
  const connection = await connectDatabase();
  console.log(`MongoDB connected: ${connection.host}/${connection.name}`);
  createApp().listen(port, () => console.log(`Server running on port ${port}`));
} catch (error) {
  console.error(`Unable to start server: ${error.message}`);
  process.exit(1);
}
