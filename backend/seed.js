// Creates the admin account from .env  ->  npm run seed
require('dotenv').config();
const connectDB = require('./config/db');
const User = require('./models/User');

(async () => {
  await connectDB();
  const email = (process.env.ADMIN_EMAIL || 'admin@docbook.com').toLowerCase();
  if (await User.findOne({ email })) console.log('Admin already exists:', email);
  else {
    await User.create({ name: process.env.ADMIN_NAME || 'Clinic Admin', email, password: process.env.ADMIN_PASSWORD || 'admin123', role: 'admin' });
    console.log('Admin created:', email);
  }
  process.exit(0);
})();
