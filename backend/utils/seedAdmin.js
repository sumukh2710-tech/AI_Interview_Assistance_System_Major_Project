const bcrypt = require('bcryptjs');
const { connectDatabase } = require('../config/db');
const User = require('../models/User');

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || '';
  const fullName = process.env.ADMIN_NAME || 'Platform Administrator';

  if (!email || !password) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env before running seed:admin.');
    process.exit(1);
  }

  const conn = await connectDatabase();
  if (!conn) {
    console.error('MONGODB_URI is required to seed an admin account.');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await User.updateOne(
    { email },
    {
      $set: {
        fullName,
        email,
        passwordHash,
        role: 'admin',
        authProvider: 'local',
        isActive: true,
      },
    },
    { upsert: true }
  );

  console.log(`[SeedAdmin] Admin account ready: ${email}`);
  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error('[SeedAdmin] Error:', err);
  process.exit(1);
});
