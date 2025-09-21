const winston = require("winston");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const {
  Product,
  Review,
  ReviewSummary,
  ReviewTheme,
  AnalyticsEvent,
} = require("../models");
const AdvancedReviewClassifier = require("./AdvancedReviewClassifier");
const LanguageTranslationService = require("./LanguageTranslationService");

// Configure logger
const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

/**
 * Data Import Service for Review Datasets
 *
 * This service provides comprehensive data import capabilities for:
 * - JSON review dataset import
 * - Data validation and cleaning
 * - Batch processing with progress tracking
 * - Automatic AI analysis triggering
 * - Import statistics and reporting
 */
class DataImportService {
  constructor() {
    this.supportedFormats = ["json", "csv"];
    this.maxFileSize = 100 * 1024 * 1024; // 100MB
    this.batchSize = 100; // Process reviews in batches
    this.importDir = path.join(__dirname, "../../data/imports");

    // Create import directory if it doesn't exist
    this.ensureImportDir();

    logger.info("📥 Data Import Service initialized");
  }

  /**
   * Process JSON data directly (without file)
   */
  async processJsonData(jsonData, options = {}) {
    try {
      const {
        productId = null,
        autoCreateProducts = true,
        triggerAIAnalysis = true,
        validateData = true,
        translateReviews = false,
        targetLanguage = "en",
        batchSize = this.batchSize,
      } = options;

      logger.info(`📥 Processing JSON data directly`);

      // Validate JSON structure
      if (validateData) {
        await this.validateJsonStructure(jsonData);
      }

      // Initialize import session
      const importSession = await this.createImportSession(
        "json_data",
        options
      );

      try {
        // Process the data
        const importResult = await this.processImportData(
          jsonData,
          importSession,
          {
            productId,
            autoCreateProducts,
            triggerAIAnalysis,
            translateReviews,
            targetLanguage,
            batchSize,
          }
        );

        // Update import session with results
        await this.updateImportSession(importSession.id, {
          status: "completed",
          results: importResult,
          completed_at: new Date(),
        });

        logger.info(
          `✅ JSON data processing completed successfully: ${importResult.summary.total_processed} items processed`
        );
        return {
          success: true,
          import_session_id: importSession.id,
          results: importResult,
        };
      } catch (error) {
        // Update import session with error
        await this.updateImportSession(importSession.id, {
          status: "failed",
          error_message: error.message,
          failed_at: new Date(),
        });

        throw error;
      }
    } catch (error) {
      logger.error("❌ Error processing JSON data:", error);
      return {
        success: false,
        error: error.message,
        error_code: "JSON_PROCESSING_ERROR",
      };
    }
  }

  /**
   * Import review dataset from JSON file
   */
  async importReviewDataset(filePath, options = {}) {
    try {
      const {
        productId = null,
        autoCreateProducts = true,
        triggerAIAnalysis = true,
        validateData = true,
        translateReviews = false,
        targetLanguage = "en",
        batchSize = this.batchSize,
      } = options;

      logger.info(`📥 Starting import of review dataset: ${filePath}`);

      // Validate file
      await this.validateImportFile(filePath);

      // Read and parse JSON file
      const jsonData = await this.readJsonFile(filePath);

      // Validate JSON structure
      if (validateData) {
        await this.validateJsonStructure(jsonData);
      }

      // Initialize import session
      const importSession = await this.createImportSession(filePath, options);

      try {
        // Process the data
        const importResult = await this.processImportData(
          jsonData,
          importSession,
          {
            productId,
            autoCreateProducts,
            triggerAIAnalysis,
            translateReviews,
            targetLanguage,
            batchSize,
          }
        );

        // Update import session with results
        await this.updateImportSession(importSession.id, {
          status: "completed",
          results: importResult,
          completed_at: new Date(),
        });

        logger.info(
          `✅ Import completed successfully: ${importResult.summary.total_processed} items processed`
        );
        return {
          success: true,
          import_session_id: importSession.id,
          results: importResult,
        };
      } catch (error) {
        // Update import session with error
        await this.updateImportSession(importSession.id, {
          status: "failed",
          error_message: error.message,
          failed_at: new Date(),
        });

        throw error;
      }
    } catch (error) {
      logger.error("❌ Error importing review dataset:", error);
      return {
        success: false,
        error: error.message,
        error_code: "IMPORT_ERROR",
      };
    }
  }

  /**
   * Process import data in batches
   */
  async processImportData(jsonData, importSession, options) {
    const {
      productId,
      autoCreateProducts,
      triggerAIAnalysis,
      translateReviews,
      targetLanguage,
      batchSize,
    } = options;

    const results = {
      products_created: 0,
      products_updated: 0,
      reviews_created: 0,
      reviews_updated: 0,
      reviews_skipped: 0,
      errors: [],
      processing_stats: {
        total_items: 0,
        processed_items: 0,
        failed_items: 0,
        start_time: new Date(),
        end_time: null,
      },
    };

    // Determine data structure and extract items
    const items = this.extractItemsFromJson(jsonData);
    results.processing_stats.total_items = items.length;

    logger.info(
      `📊 Processing ${items.length} items in batches of ${batchSize}`
    );

    // Process items in batches
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);

      try {
        const batchResult = await this.processBatch(batch, importSession, {
          productId,
          autoCreateProducts,
          translateReviews,
          targetLanguage,
        });

        // Update results
        results.products_created += batchResult.products_created;
        results.products_updated += batchResult.products_updated;
        results.reviews_created += batchResult.reviews_created;
        results.reviews_updated += batchResult.reviews_updated;
        results.reviews_skipped += batchResult.reviews_skipped;
        results.errors.push(...batchResult.errors);
        results.processing_stats.processed_items += batchResult.processed_items;
        results.processing_stats.failed_items += batchResult.failed_items;

        // Update progress
        const progress = Math.round(
          (results.processing_stats.processed_items /
            results.processing_stats.total_items) *
            100
        );
        await this.updateImportSession(importSession.id, {
          progress_percentage: progress,
          processed_items: results.processing_stats.processed_items,
        });

        logger.info(
          `📈 Batch ${
            Math.floor(i / batchSize) + 1
          } completed: ${progress}% progress`
        );

        // Add delay between batches to avoid overwhelming the system
        if (i + batchSize < items.length) {
          await this.delay(1000); // 1 second delay
        }
      } catch (error) {
        logger.error(
          `❌ Error processing batch ${Math.floor(i / batchSize) + 1}:`,
          error
        );
        results.errors.push({
          batch: Math.floor(i / batchSize) + 1,
          error: error.message,
          items_affected: batch.length,
        });
        results.processing_stats.failed_items += batch.length;
      }
    }

    results.processing_stats.end_time = new Date();
    results.summary = this.generateImportSummary(results);

    // Trigger AI analysis if requested
    if (triggerAIAnalysis && results.reviews_created > 0) {
      await this.triggerAIAnalysisForImportedData(results);
    }

    return results;
  }

  /**
   * Process a batch of items
   */
  async processBatch(batch, importSession, options) {
    const { productId, autoCreateProducts, translateReviews, targetLanguage } =
      options;

    const batchResult = {
      products_created: 0,
      products_updated: 0,
      reviews_created: 0,
      reviews_updated: 0,
      reviews_skipped: 0,
      errors: [],
      processed_items: 0,
      failed_items: 0,
    };

    for (const item of batch) {
      try {
        // Determine if this is a product or review
        if (this.isProductItem(item)) {
          const productResult = await this.processProductItem(
            item,
            productId,
            autoCreateProducts
          );
          if (productResult.created) batchResult.products_created++;
          if (productResult.updated) batchResult.products_updated++;
        } else if (this.isReviewItem(item)) {
          const reviewResult = await this.processReviewItem(
            item,
            productId,
            translateReviews,
            targetLanguage
          );
          if (reviewResult.created) batchResult.reviews_created++;
          if (reviewResult.updated) batchResult.reviews_updated++;
          if (reviewResult.skipped) batchResult.reviews_skipped++;
        } else {
          batchResult.reviews_skipped++;
        }

        batchResult.processed_items++;
      } catch (error) {
        logger.error(`❌ Error processing item:`, error);
        batchResult.errors.push({
          item: item,
          error: error.message,
        });
        batchResult.failed_items++;
      }
    }

    return batchResult;
  }

  /**
   * Process a product item
   */
  async processProductItem(item, targetProductId, autoCreateProducts) {
    try {
      if (targetProductId) {
        // Update existing product
        const product = await Product.findByPk(targetProductId);
        if (product) {
          await product.update(this.mapProductData(item));
          return { created: false, updated: true };
        }
      } else if (autoCreateProducts) {
        // Create new product
        const product = await Product.create(this.mapProductData(item));
        return { created: true, updated: false, product_id: product.id };
      }

      return { created: false, updated: false };
    } catch (error) {
      logger.error("Error processing product item:", error);
      throw error;
    }
  }

  /**
   * Process a review item
   */
  async processReviewItem(item, productId, translateReviews, targetLanguage) {
    try {
      // Find or create product
      let targetProductId = productId;
      if (!targetProductId && item.product_id) {
        targetProductId = item.product_id;
      } else if (!targetProductId && item.product) {
        // Create product from review data
        const product = await Product.create(this.mapProductData(item.product));
        targetProductId = product.id;
      }

      if (!targetProductId) {
        return {
          created: false,
          updated: false,
          skipped: true,
          reason: "No product ID",
        };
      }

      // Check if review already exists
      const existingReview = await Review.findOne({
        where: {
          product_id: targetProductId,
          text: item.text,
          user_name: item.user_name,
        },
      });

      if (existingReview) {
        return {
          created: false,
          updated: false,
          skipped: true,
          reason: "Review already exists",
        };
      }

      // Translate review if requested
      let reviewText = item.text;
      let reviewTitle = item.title;
      let reviewLanguage = item.language || "en";

      if (
        translateReviews &&
        targetLanguage &&
        targetLanguage !== reviewLanguage
      ) {
        try {
          const translationResult =
            await LanguageTranslationService.translateText(
              reviewText,
              reviewLanguage,
              targetLanguage
            );
          reviewText = translationResult;
          reviewLanguage = targetLanguage;
        } catch (translationError) {
          logger.warn(
            "Translation failed, using original text:",
            translationError
          );
        }
      }

      // Create review
      const review = await Review.create({
        product_id: targetProductId,
        user_id: item.user_id || null,
        user_name: item.user_name || "Anonymous",
        rating: item.rating,
        title: reviewTitle,
        text: reviewText,
        language: reviewLanguage,
        verified_purchase: item.verified_purchase || false,
        helpful_votes: item.helpful_votes || 0,
        total_votes: item.total_votes || 0,
        images: item.images || [],
        review_date: item.review_date ? new Date(item.review_date) : new Date(),
        purchase_date: item.purchase_date ? new Date(item.purchase_date) : null,
        source: "import",
        metadata: {
          import_session: "imported",
          original_language: item.language || "en",
          translated: translateReviews && targetLanguage !== reviewLanguage,
        },
      });

      // Update product review statistics
      const product = await Product.findByPk(targetProductId);
      if (product) {
        await product.updateReviewStats(item.rating);
      }

      return { created: true, updated: false, review_id: review.id };
    } catch (error) {
      logger.error("Error processing review item:", error);
      throw error;
    }
  }

  /**
   * Extract items from JSON data
   */
  extractItemsFromJson(jsonData) {
    if (Array.isArray(jsonData)) {
      return jsonData;
    } else if (jsonData.reviews && Array.isArray(jsonData.reviews)) {
      return jsonData.reviews;
    } else if (jsonData.products && Array.isArray(jsonData.products)) {
      return jsonData.products;
    } else if (jsonData.data && Array.isArray(jsonData.data)) {
      return jsonData.data;
    } else {
      throw new Error(
        "Invalid JSON structure. Expected array or object with reviews/products/data array"
      );
    }
  }

  /**
   * Check if item is a product
   */
  isProductItem(item) {
    return (
      item &&
      (item.name ||
        item.title ||
        item.product_name ||
        (item.category && !item.rating) ||
        (item.price && !item.text))
    );
  }

  /**
   * Check if item is a review
   */
  isReviewItem(item) {
    return (
      item &&
      (item.text ||
        item.review_text ||
        item.comment ||
        (item.rating && (item.text || item.review_text || item.comment)))
    );
  }

  /**
   * Map product data from import item
   */
  mapProductData(item) {
    return {
      name: item.name || item.title || item.product_name || "Imported Product",
      description: item.description || item.desc || "",
      category: item.category || "General",
      brand: item.brand || "Unknown",
      price: item.price || 0,
      price_range: item.price_range || "budget",
      image_url: item.image_url || item.image || "",
      is_active: true,
      ai_analysis_enabled: true,
    };
  }

  /**
   * Validate import file
   */
  async validateImportFile(filePath) {
    if (!fs.existsSync(filePath)) {
      throw new Error("Import file not found");
    }

    const stats = fs.statSync(filePath);
    if (stats.size > this.maxFileSize) {
      throw new Error(
        `File too large. Maximum size: ${this.maxFileSize / (1024 * 1024)}MB`
      );
    }

    const ext = path.extname(filePath).toLowerCase();
    if (!this.supportedFormats.includes(ext.substring(1))) {
      throw new Error(
        `Unsupported file format. Supported formats: ${this.supportedFormats.join(
          ", "
        )}`
      );
    }
  }

  /**
   * Read and parse JSON file
   */
  async readJsonFile(filePath) {
    try {
      const fileContent = fs.readFileSync(filePath, "utf8");
      return JSON.parse(fileContent);
    } catch (error) {
      throw new Error(`Failed to parse JSON file: ${error.message}`);
    }
  }

  /**
   * Validate JSON structure
   */
  async validateJsonStructure(jsonData) {
    if (!jsonData) {
      throw new Error("Empty JSON data");
    }

    // Basic validation - can be enhanced based on requirements
    const items = this.extractItemsFromJson(jsonData);
    if (items.length === 0) {
      throw new Error("No items found in JSON data");
    }

    // Validate first few items
    const sampleSize = Math.min(5, items.length);
    for (let i = 0; i < sampleSize; i++) {
      const item = items[i];
      if (!item || typeof item !== "object") {
        throw new Error(`Invalid item at index ${i}: not an object`);
      }
    }

    logger.info(
      `✅ JSON structure validation passed for ${items.length} items`
    );
  }

  /**
   * Create import session
   */
  async createImportSession(filePath, options) {
    const session = {
      id: uuidv4(),
      file_path: filePath,
      file_name: path.basename(filePath),
      status: "processing",
      options: options,
      created_at: new Date(),
      progress_percentage: 0,
      processed_items: 0,
      total_items: 0,
    };

    // In a real system, this would be stored in database
    // For now, we'll just log it
    logger.info(`📋 Created import session: ${session.id}`);
    return session;
  }

  /**
   * Update import session
   */
  async updateImportSession(sessionId, updates) {
    // In a real system, this would update the database
    logger.info(`📋 Updated import session ${sessionId}:`, updates);
  }

  /**
   * Generate import summary
   */
  generateImportSummary(results) {
    const processingTime =
      results.processing_stats.end_time - results.processing_stats.start_time;

    return {
      total_processed: results.processing_stats.processed_items,
      total_failed: results.processing_stats.failed_items,
      success_rate:
        results.processing_stats.processed_items > 0
          ? Math.round(
              (results.processing_stats.processed_items /
                results.processing_stats.total_items) *
                100
            )
          : 0,
      products_created: results.products_created,
      products_updated: results.products_updated,
      reviews_created: results.reviews_created,
      reviews_updated: results.reviews_updated,
      reviews_skipped: results.reviews_skipped,
      error_count: results.errors.length,
      processing_time_ms: processingTime,
      processing_time_formatted: this.formatDuration(processingTime),
    };
  }

  /**
   * Trigger AI analysis for imported data
   */
  async triggerAIAnalysisForImportedData(results) {
    try {
      logger.info("🤖 Triggering AI analysis for imported data");

      // Get unique product IDs from created/updated reviews
      const productIds = new Set();

      // This would be enhanced to get actual product IDs from the results
      // For now, we'll just log the intention
      logger.info(
        `📊 AI analysis will be triggered for products with new reviews`
      );
    } catch (error) {
      logger.error("Error triggering AI analysis:", error);
    }
  }

  /**
   * Format duration in human-readable format
   */
  formatDuration(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  /**
   * Ensure import directory exists
   */
  ensureImportDir() {
    try {
      if (!fs.existsSync(this.importDir)) {
        fs.mkdirSync(this.importDir, { recursive: true });
        logger.info(`📁 Created import directory: ${this.importDir}`);
      }
    } catch (error) {
      logger.error("Error creating import directory:", error);
    }
  }

  /**
   * Get import statistics
   */
  async getImportStatistics() {
    try {
      // This would query the database for actual statistics
      // For now, return mock data
      return {
        total_imports: 0,
        successful_imports: 0,
        failed_imports: 0,
        total_reviews_imported: 0,
        total_products_imported: 0,
        last_import_date: null,
      };
    } catch (error) {
      logger.error("Error getting import statistics:", error);
      throw error;
    }
  }

  /**
   * Utility method for delay
   */
  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

module.exports = new DataImportService();
