const { Product, Review, sequelize } = require("../models");
const winston = require("winston");

// Configure logger
const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message }) => {
      return `${timestamp} [${level.toUpperCase()}]: ${message}`;
    })
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: "logs/clear_dataset.log" }),
  ],
});

async function clearDataset() {
  try {
    logger.info("🗑️ Starting dataset clearing process...");

    // Connect to database
    await sequelize.authenticate();
    logger.info("✅ Database connection established");

    // Get counts before clearing
    const productCountBefore = await Product.count();
    const reviewCountBefore = await Review.count();

    logger.info(`📊 Current dataset size:`);
    logger.info(`   Products: ${productCountBefore}`);
    logger.info(`   Reviews: ${reviewCountBefore}`);

    // Clear all reviews first (due to foreign key constraints)
    logger.info("🗑️ Clearing all reviews...");
    const deletedReviews = await Review.destroy({
      where: {},
      force: true, // Hard delete
    });
    logger.info(`✅ Deleted ${deletedReviews} reviews`);

    // Clear all products
    logger.info("🗑️ Clearing all products...");
    const deletedProducts = await Product.destroy({
      where: {},
      force: true, // Hard delete
    });
    logger.info(`✅ Deleted ${deletedProducts} products`);

    // Verify clearing
    const productCountAfter = await Product.count();
    const reviewCountAfter = await Review.count();

    logger.info(`📊 Dataset after clearing:`);
    logger.info(`   Products: ${productCountAfter}`);
    logger.info(`   Reviews: ${reviewCountAfter}`);

    if (productCountAfter === 0 && reviewCountAfter === 0) {
      logger.info("✅ Dataset cleared successfully!");
    } else {
      logger.warn("⚠️ Dataset may not be completely cleared");
    }
  } catch (error) {
    logger.error("❌ Error clearing dataset:", error);
    throw error;
  } finally {
    await sequelize.close();
    logger.info("🔌 Database connection closed");
  }
}

// Main execution function
async function main() {
  try {
    await clearDataset();
  } catch (error) {
    logger.error("❌ Dataset clearing failed:", error);
    process.exit(1);
  }
}

// Run the script if executed directly
if (require.main === module) {
  main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
}

module.exports = clearDataset;
