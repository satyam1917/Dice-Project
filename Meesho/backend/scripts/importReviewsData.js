const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const winston = require("winston");

// Import database models
const { Product, Review, sequelize } = require("../models");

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
    new winston.transports.File({ filename: "logs/import.log" }),
  ],
});

class ReviewsDataImporter {
  constructor() {
    this.batchSize = 50; // Process in smaller batches for better performance
    this.stats = {
      productsProcessed: 0,
      productsCreated: 0,
      productsUpdated: 0,
      reviewsProcessed: 0,
      reviewsCreated: 0,
      reviewsSkipped: 0,
      errors: [],
    };
  }

  async importReviewsData(jsonFilePath) {
    try {
      logger.info("🚀 Starting reviews data import process...");

      // Read and parse JSON file
      const jsonData = await this.readJsonFile(jsonFilePath);

      // Validate JSON structure
      this.validateJsonStructure(jsonData);

      // Connect to database
      await sequelize.authenticate();
      logger.info("✅ Database connection established");

      // Process products first
      if (jsonData.products && Array.isArray(jsonData.products)) {
        logger.info(`📦 Processing ${jsonData.products.length} products...`);
        await this.processProducts(jsonData.products);
      }

      // Process reviews
      if (jsonData.reviews && Array.isArray(jsonData.reviews)) {
        logger.info(`📝 Processing ${jsonData.reviews.length} reviews...`);
        await this.processReviews(jsonData.reviews);
      }

      // Print final statistics
      this.printImportStatistics();

      logger.info("✅ Reviews data import completed successfully!");
    } catch (error) {
      logger.error("❌ Error during import process:", error);
      throw error;
    }
  }

  async readJsonFile(filePath) {
    try {
      const fileContent = fs.readFileSync(filePath, "utf8");
      return JSON.parse(fileContent);
    } catch (error) {
      throw new Error(`Failed to read JSON file: ${error.message}`);
    }
  }

  validateJsonStructure(jsonData) {
    if (!jsonData) {
      throw new Error("Empty JSON data");
    }

    if (!jsonData.products || !Array.isArray(jsonData.products)) {
      throw new Error(
        "Invalid JSON structure: missing or invalid products array"
      );
    }

    if (!jsonData.reviews || !Array.isArray(jsonData.reviews)) {
      throw new Error(
        "Invalid JSON structure: missing or invalid reviews array"
      );
    }

    logger.info(`✅ JSON structure validation passed`);
    logger.info(`   - Products: ${jsonData.products.length}`);
    logger.info(`   - Reviews: ${jsonData.reviews.length}`);
  }

  async processProducts(products) {
    const productMap = new Map(); // To map old product_id to new product_id

    for (let i = 0; i < products.length; i += this.batchSize) {
      const batch = products.slice(i, i + this.batchSize);

      try {
        for (const productData of batch) {
          await this.processProduct(productData, productMap);
          this.stats.productsProcessed++;
        }

        logger.info(
          `📦 Processed products batch ${
            Math.floor(i / this.batchSize) + 1
          }/${Math.ceil(products.length / this.batchSize)}`
        );

        // Small delay to prevent overwhelming the database
        await this.delay(100);
      } catch (error) {
        logger.error(
          `❌ Error processing products batch ${
            Math.floor(i / this.batchSize) + 1
          }:`,
          error
        );
        this.stats.errors.push({
          type: "product_batch",
          batch: Math.floor(i / this.batchSize) + 1,
          error: error.message,
        });
      }
    }

    // Store product map for review processing
    this.productMap = productMap;
  }

  async processProduct(productData, productMap) {
    try {
      // Check if product already exists by name and category
      const existingProduct = await Product.findOne({
        where: {
          name: productData.name,
          category: this.mapCategory(productData.category),
        },
      });

      if (existingProduct) {
        // Update existing product
        await existingProduct.update({
          description: productData.description || existingProduct.description,
          brand: productData.brand || existingProduct.brand,
          price: productData.price || existingProduct.price,
          price_range: this.determinePriceRange(productData.price),
          image_urls: productData.image_url
            ? [productData.image_url]
            : existingProduct.image_urls,
          specifications: {
            ...existingProduct.specifications,
            original_product_id: productData.product_id,
          },
        });

        productMap.set(productData.product_id, existingProduct.id);
        this.stats.productsUpdated++;
        logger.debug(`📦 Updated product: ${productData.name}`);
      } else {
        // Create new product
        const newProduct = await Product.create({
          name: productData.name,
          description: productData.description || "",
          category: this.mapCategory(productData.category),
          brand: productData.brand || "Unknown",
          price: productData.price || 0,
          price_range: this.determinePriceRange(productData.price),
          image_urls: productData.image_url ? [productData.image_url] : [],
          specifications: {
            original_product_id: productData.product_id,
          },
          is_active: true,
          ai_analysis_enabled: true,
        });

        productMap.set(productData.product_id, newProduct.id);
        this.stats.productsCreated++;
        logger.debug(`📦 Created product: ${productData.name}`);
      }
    } catch (error) {
      logger.error(`❌ Error processing product ${productData.name}:`, error);
      this.stats.errors.push({
        type: "product",
        product_name: productData.name,
        error: error.message,
      });
    }
  }

  async processReviews(reviews) {
    for (let i = 0; i < reviews.length; i += this.batchSize) {
      const batch = reviews.slice(i, i + this.batchSize);

      try {
        for (const reviewData of batch) {
          await this.processReview(reviewData);
          this.stats.reviewsProcessed++;
        }

        logger.info(
          `📝 Processed reviews batch ${
            Math.floor(i / this.batchSize) + 1
          }/${Math.ceil(reviews.length / this.batchSize)}`
        );

        // Small delay to prevent overwhelming the database
        await this.delay(100);
      } catch (error) {
        logger.error(
          `❌ Error processing reviews batch ${
            Math.floor(i / this.batchSize) + 1
          }:`,
          error
        );
        this.stats.errors.push({
          type: "review_batch",
          batch: Math.floor(i / this.batchSize) + 1,
          error: error.message,
        });
      }
    }
  }

  async processReview(reviewData) {
    try {
      // Get the new product ID from our mapping
      const newProductId = this.productMap.get(reviewData.product_id);

      if (!newProductId) {
        logger.warn(
          `⚠️  No product found for review with product_id: ${reviewData.product_id}`
        );
        this.stats.reviewsSkipped++;
        return;
      }

      // Check if review already exists
      const existingReview = await Review.findOne({
        where: {
          product_id: newProductId,
          text: reviewData.text,
          user_name: reviewData.user_name,
        },
      });

      if (existingReview) {
        this.stats.reviewsSkipped++;
        logger.debug(
          `📝 Skipped duplicate review for product: ${reviewData.product_id}`
        );
        return;
      }

      // Validate and clean review text
      let reviewText = reviewData.text || "";
      if (reviewText.length < 3) {
        reviewText = reviewText.padEnd(3, "."); // Pad short reviews to meet minimum length
      }

      // Create new review
      await Review.create({
        product_id: newProductId,
        user_name: reviewData.user_name || "Anonymous",
        rating: reviewData.rating,
        title: reviewData.title || "",
        text: reviewText,
        language: reviewData.language || "en",
        verified_purchase: reviewData.verified_purchase || false,
        helpful_votes: 0,
        total_votes: 0,
        images: [],
        review_date: new Date(),
        source: "import",
        moderation_status: "approved",
        is_spam: false,
        is_inappropriate: false,
        metadata: {
          import_session: "reviews_json_import",
          original_product_id: reviewData.product_id,
          original_language: reviewData.language || "en",
          original_text_length: (reviewData.text || "").length,
          text_padded: (reviewData.text || "").length < 3,
        },
      });

      this.stats.reviewsCreated++;
      logger.debug(`📝 Created review for product: ${reviewData.product_id}`);
    } catch (error) {
      logger.error(`❌ Error processing review:`, error);
      this.stats.errors.push({
        type: "review",
        product_id: reviewData.product_id,
        user_name: reviewData.user_name,
        error: error.message,
      });
    }
  }

  mapCategory(category) {
    const categoryMap = {
      Accessories: "fashion",
      Clothing: "fashion",
      Home: "home",
      Electronics: "electronics",
      Beauty: "beauty",
      Sports: "sports",
      Books: "books",
      Toys: "toys",
      Automotive: "automotive",
    };

    return categoryMap[category] || "other";
  }

  determinePriceRange(price) {
    if (!price || price <= 0) return "budget";
    if (price < 500) return "budget";
    if (price < 2000) return "mid-range";
    if (price < 10000) return "premium";
    return "luxury";
  }

  printImportStatistics() {
    logger.info("\n📊 IMPORT STATISTICS");
    logger.info("==================");
    logger.info(`Products processed: ${this.stats.productsProcessed}`);
    logger.info(`Products created: ${this.stats.productsCreated}`);
    logger.info(`Products updated: ${this.stats.productsUpdated}`);
    logger.info(`Reviews processed: ${this.stats.reviewsProcessed}`);
    logger.info(`Reviews created: ${this.stats.reviewsCreated}`);
    logger.info(`Reviews skipped: ${this.stats.reviewsSkipped}`);
    logger.info(`Errors encountered: ${this.stats.errors.length}`);

    if (this.stats.errors.length > 0) {
      logger.warn("\n⚠️  ERRORS ENCOUNTERED:");
      this.stats.errors.forEach((error, index) => {
        logger.warn(`${index + 1}. ${error.type}: ${error.error}`);
      });
    }
  }

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Main execution function
async function main() {
  const importer = new ReviewsDataImporter();

  try {
    // Path to the reviews.json file
    const jsonFilePath = path.join(__dirname, "../../../../reviews.json");

    // Check if file exists
    if (!fs.existsSync(jsonFilePath)) {
      throw new Error(`Reviews file not found at: ${jsonFilePath}`);
    }

    logger.info(`📁 Found reviews file: ${jsonFilePath}`);

    // Start import process
    await importer.importReviewsData(jsonFilePath);
  } catch (error) {
    logger.error("❌ Import failed:", error);
    process.exit(1);
  } finally {
    // Close database connection
    await sequelize.close();
    logger.info("🔌 Database connection closed");
  }
}

// Run the import if this script is executed directly
if (require.main === module) {
  main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
}

module.exports = ReviewsDataImporter;
