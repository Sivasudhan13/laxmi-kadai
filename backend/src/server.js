import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { seedIfEmpty, ensureExtendedBoutiqueCatalog } from './seed/seedData.js';

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB();
    if (process.env.AUTO_SEED !== 'false') {
      await seedIfEmpty();
      await ensureExtendedBoutiqueCatalog();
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
