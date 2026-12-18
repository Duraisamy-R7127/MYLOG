
require('dotenv').config();

const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const app = require('./app');
const connectDB = require('./config/db');
const { ensureOwnerUser } = require('./utils/ownerBootstrap');
const { initWebPush } = require('./services/pushService');
const { startReminderCron } = require('./services/reminderCron');

const PORT = process.env.PORT || 3500;

const startServer = async () => {
  try {
    await connectDB();
    await ensureOwnerUser();
    initWebPush();
    startReminderCron();

    app.listen(PORT, () => {
      console.log(`MyLog backend server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start MyLog server:', err.message);
    process.exit(1);
  }
};

startServer();
