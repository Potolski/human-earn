const { Sequelize } = require('sequelize');

// Initialize Sequelize
const sequelize = new Sequelize(
  process.env.DATABASE_URL || 'sqlite::memory:',
  {
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    dialectOptions:
      process.env.DATABASE_URL?.startsWith('postgres')
        ? {
            ssl: {
              require: true,
              rejectUnauthorized: false,
            },
          }
        : undefined,
  }
);

async function initDatabase() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection established');

    // Sync models
    await sequelize.sync({ alter: process.env.NODE_ENV === 'development' });
    console.log('✅ Database models synced');
  } catch (error) {
    console.error('❌ Unable to connect to database:', error);
    throw error;
  }
}

module.exports = {
  sequelize,
  initDatabase,
};

