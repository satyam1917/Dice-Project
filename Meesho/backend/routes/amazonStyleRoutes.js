const express = require("express");
const router = express.Router();
const Joi = require("joi");
const winston = require("winston");
const { Product, Review, ReviewSummary, ReviewTheme } = require("../models");
const AmazonStyleReviewService = require("../services/AmazonStyleReviewService");

const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

// Get categorized reviews for a product
router.get("/product/:productId/categories", async (req, res) => {
  try {
    const { productId } = req.params;
    const { force_refresh } = req.query;

    // Verify product exists
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: "Product not found",
        code: "PRODUCT_NOT_FOUND",
      });
    }

    logger.info(`🏪 Getting categorized reviews for product ${productId}`);

    // Check if we have recent categorization data
    if (!force_refresh) {
      const existingSummary = await ReviewSummary.findOne({
        where: { product_id: productId },
        order: [["updated_at", "DESC"]],
      });

      if (
        existingSummary &&
        existingSummary.updated_at > new Date(Date.now() - 24 * 60 * 60 * 1000)
      ) {
        // Return cached data if less than 24 hours old
        const themes = await ReviewTheme.findAll({
          where: { product_id: productId },
          order: [["total_mentions", "DESC"]],
        });

        return res.json({
          success: true,
          data: {
            product_id: productId,
            product_name: product.name,
            total_reviews: existingSummary.total_reviews,
            average_rating: existingSummary.average_rating,
            categories: existingSummary.category_breakdown,
            sentiment_breakdown: existingSummary.sentiment_breakdown,
            themes: themes,
            last_updated: existingSummary.updated_at,
            cached: true,
          },
        });
      }
    }

    // Perform fresh categorization
    const result = await AmazonStyleReviewService.categorizeReviews(productId);

    res.json({
      success: true,
      data: {
        ...result,
        product_name: product.name,
        cached: false,
      },
    });
  } catch (error) {
    logger.error(`❌ Error getting categorized reviews: ${error.message}`, {
      stack: error.stack,
    });
    res.status(500).json({
      error: "Failed to get categorized reviews",
      code: "CATEGORIZATION_ERROR",
      details: error.message,
    });
  }
});

// Get insights for a specific category
router.get("/product/:productId/category/:category", async (req, res) => {
  try {
    const { productId, category } = req.params;

    // Verify product exists
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: "Product not found",
        code: "PRODUCT_NOT_FOUND",
      });
    }

    logger.info(
      `🔍 Getting insights for category ${category} in product ${productId}`
    );

    const result = await AmazonStyleReviewService.getCategoryInsights(
      productId,
      category
    );

    res.json({
      success: true,
      data: {
        ...result,
        product_name: product.name,
      },
    });
  } catch (error) {
    logger.error(`❌ Error getting category insights: ${error.message}`, {
      stack: error.stack,
    });
    res.status(500).json({
      error: "Failed to get category insights",
      code: "CATEGORY_INSIGHTS_ERROR",
      details: error.message,
    });
  }
});

// Get available categories
router.get("/categories", async (req, res) => {
  try {
    const categories = AmazonStyleReviewService.getAvailableCategories();

    res.json({
      success: true,
      data: {
        categories: categories,
        total_categories: categories.length,
      },
    });
  } catch (error) {
    logger.error(`❌ Error getting available categories: ${error.message}`);
    res.status(500).json({
      error: "Failed to get available categories",
      code: "CATEGORIES_FETCH_ERROR",
    });
  }
});

// Get review summary with categories
router.get("/product/:productId/summary", async (req, res) => {
  try {
    const { productId } = req.params;

    // Verify product exists
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: "Product not found",
        code: "PRODUCT_NOT_FOUND",
      });
    }

    const summary = await ReviewSummary.findOne({
      where: { product_id: productId },
      order: [["updated_at", "DESC"]],
    });

    const themes = await ReviewTheme.findAll({
      where: { product_id: productId },
      order: [["total_mentions", "DESC"]],
    });

    if (!summary) {
      return res.json({
        success: true,
        data: {
          product_id: productId,
          product_name: product.name,
          total_reviews: 0,
          average_rating: "0.0",
          categories: {},
          sentiment_breakdown: {
            total_reviews: 0,
            positive: 0,
            negative: 0,
            neutral: 0,
            positive_percentage: 0,
            negative_percentage: 0,
            neutral_percentage: 0,
          },
          themes: [],
          message: "No reviews found for this product",
        },
      });
    }

    res.json({
      success: true,
      data: {
        product_id: productId,
        product_name: product.name,
        total_reviews: summary.total_reviews,
        average_rating: summary.average_rating,
        categories: summary.category_breakdown || {},
        sentiment_breakdown: summary.sentiment_breakdown || {},
        themes: themes,
        last_updated: summary.updated_at,
      },
    });
  } catch (error) {
    logger.error(`❌ Error getting review summary: ${error.message}`, {
      stack: error.stack,
    });
    res.status(500).json({
      error: "Failed to get review summary",
      code: "SUMMARY_FETCH_ERROR",
      details: error.message,
    });
  }
});

// Force refresh categorization for a product
router.post("/product/:productId/refresh", async (req, res) => {
  try {
    const { productId } = req.params;

    // Verify product exists
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: "Product not found",
        code: "PRODUCT_NOT_FOUND",
      });
    }

    logger.info(`🔄 Force refreshing categorization for product ${productId}`);

    const result = await AmazonStyleReviewService.categorizeReviews(productId, {
      force: true,
    });

    res.json({
      success: true,
      data: {
        ...result,
        product_name: product.name,
        refreshed: true,
        refresh_timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error(`❌ Error refreshing categorization: ${error.message}`, {
      stack: error.stack,
    });
    res.status(500).json({
      error: "Failed to refresh categorization",
      code: "REFRESH_ERROR",
      details: error.message,
    });
  }
});

// Get category comparison between products
router.post("/compare-categories", async (req, res) => {
  try {
    const { product_ids, category } = req.body;

    if (!product_ids || !Array.isArray(product_ids) || product_ids.length < 2) {
      return res.status(400).json({
        error: "At least 2 product IDs required for comparison",
        code: "INVALID_PRODUCT_IDS",
      });
    }

    const comparison = [];

    for (const productId of product_ids) {
      const product = await Product.findByPk(productId);
      if (!product) continue;

      const theme = await ReviewTheme.findOne({
        where: {
          product_id: productId,
          theme_name: category || "Quality",
        },
      });

      comparison.push({
        product_id: productId,
        product_name: product.name,
        category: category || "Quality",
        theme_data: theme || null,
      });
    }

    res.json({
      success: true,
      data: {
        comparison: comparison,
        category: category || "Quality",
        products_compared: comparison.length,
      },
    });
  } catch (error) {
    logger.error(`❌ Error comparing categories: ${error.message}`, {
      stack: error.stack,
    });
    res.status(500).json({
      error: "Failed to compare categories",
      code: "COMPARISON_ERROR",
      details: error.message,
    });
  }
});

module.exports = router;
