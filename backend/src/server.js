import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import StoreSettings from './models/StoreSettings.js';
import { seedIfEmpty } from './seed/seedData.js';

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB();
    const existingSettings = await StoreSettings.findOne();
    if (process.env.AUTO_SEED !== 'false' && !existingSettings?.skipAutoSeed) {
      await seedIfEmpty();
    }
    app.listen(PORT, () => {
      console.log(`LAXMI Backend API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
