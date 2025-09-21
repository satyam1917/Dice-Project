const { Sequelize } = require('sequelize');
const config = require('../config');
const winston = require('winston');

// Configure logger
const logger = winston.createLogger({
  level: config.logging.level,
  format: winston.format.json(),
  transports: [new winston.transports.Console()]
});

// Initialize Sequelize with SQLite for POC
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: config.database.path + config.database.name,
  logging: config.database.logging,
  define: {
    underscored: true,
    timestamps: true,
  }
});

// Import models
const Product = require('./Product')(sequelize);
const Review = require('./Review')(sequelize);
const ReviewSummary = require('./ReviewSummary')(sequelize);
const ReviewTheme = require('./ReviewTheme')(sequelize);
const UserInteraction = require('./UserInteraction')(sequelize);
const AnalyticsEvent = require('./AnalyticsEvent')(sequelize);

// Define associations
Product.hasMany(Review, { foreignKey: 'product_id', as: 'reviews' });
Review.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

Product.hasOne(ReviewSummary, { foreignKey: 'product_id', as: 'reviewSummary' });
ReviewSummary.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

Product.hasMany(ReviewTheme, { foreignKey: 'product_id', as: 'themes' });
ReviewTheme.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

Product.hasMany(UserInteraction, { foreignKey: 'product_id', as: 'interactions' });
UserInteraction.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

Review.hasMany(UserInteraction, { foreignKey: 'review_id', as: 'interactions' });
UserInteraction.belongsTo(Review, { foreignKey: 'review_id', as: 'review' });

// Database connection test
async function testConnection() {
  try {
    await sequelize.authenticate();
    logger.info('🗄️ Database connection established successfully');
    return true;
  } catch (error) {
    logger.error('❌ Unable to connect to database:', error);
    return false;
  }
}

module.exports = {
  sequelize,
  Product,
  Review,
  ReviewSummary,
  ReviewTheme,
  UserInteraction,
  AnalyticsEvent,
  testConnection
};

