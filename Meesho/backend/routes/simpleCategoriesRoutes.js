const express = require("express");
const router = express.Router();
const winston = require("winston");
const { Product, Review } = require("../models");

const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

// Simple keyword-based categorization
const CATEGORY_KEYWORDS = {
  Quality: {
    keywords: [
      "quality",
      "good",
      "bad",
      "excellent",
      "poor",
      "durable",
      "cheap",
      "solid",
      "flimsy",
      "well made",
      "build quality",
    ],
    description: "Product quality and build",
  },
  Delivery: {
    keywords: [
      "delivery",
      "shipping",
      "fast",
      "slow",
      "quick",
      "late",
      "on time",
      "packaging",
      "damaged",
      "intact",
    ],
    description: "Delivery and shipping experience",
  },
  Price: {
    keywords: [
      "price",
      "expensive",
      "cheap",
      "value",
      "worth",
      "money",
      "cost",
      "affordable",
      "overpriced",
      "budget",
    ],
    description: "Price and value for money",
  },
  Service: {
    keywords: [
      "service",
      "support",
      "customer",
      "help",
      "response",
      "staff",
      "friendly",
      "rude",
      "helpful",
      "unhelpful",
    ],
    description: "Customer service experience",
  },
  Features: {
    keywords: [
      "feature",
      "function",
      "works",
      "doesn't work",
      "easy",
      "difficult",
      "simple",
      "complex",
      "useful",
      "useless",
    ],
    description: "Product features and functionality",
  },
  Design: {
    keywords: [
      "design",
      "look",
      "appearance",
      "style",
      "beautiful",
      "ugly",
      "attractive",
      "color",
      "size",
      "shape",
    ],
    description: "Product design and appearance",
  },
  Performance: {
    keywords: [
      "performance",
      "speed",
      "fast",
      "slow",
      "efficient",
      "battery",
      "power",
      "energy",
      "effective",
      "reliable",
    ],
    description: "Product performance and efficiency",
  },
  Comfort: {
    keywords: [
      "comfortable",
      "uncomfortable",
      "fit",
      "size",
      "soft",
      "hard",
      "smooth",
      "rough",
      "easy to use",
      "ergonomic",
    ],
    description: "Comfort and usability",
  },
};

// Get categories for a product
router.get("/product/:productId/categories", async (req, res) => {
  try {
    const { productId } = req.params;

    logger.info(`🏪 Getting categories for product ${productId}`);

    // Verify product exists
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({
        error: "Product not found",
        code: "PRODUCT_NOT_FOUND",
      });
    }

    // Get all reviews for the product
    const reviews = await Review.findAll({
      where: {
        product_id: productId,
        moderation_status: "approved",
      },
      order: [["review_date", "DESC"]],
    });

    if (reviews.length === 0) {
      return res.json({
        success: true,
        data: {
          product_id: productId,
          product_name: product.name,
          total_reviews: 0,
          categories: {},
          message: "No reviews found for this product",
        },
      });
    }

    // Categorize reviews
    const categorizedReviews = {};
    const categoryStats = {};

    // Initialize category stats
    Object.keys(CATEGORY_KEYWORDS).forEach((category) => {
      categoryStats[category] = {
        total_reviews: 0,
        positive: 0,
        negative: 0,
        neutral: 0,
        positive_percentage: 0,
        negative_percentage: 0,
        neutral_percentage: 0,
        description: CATEGORY_KEYWORDS[category].description,
      };
    });

    // Process each review
    reviews.forEach((review) => {
      const text = (review.text || "").toLowerCase();
      const title = (review.title || "").toLowerCase();
      const combinedText = `${text} ${title}`;

      // Determine sentiment
      let sentiment = "neutral";
      if (review.ai_sentiment) {
        sentiment = review.ai_sentiment;
      } else if (review.rating >= 4) {
        sentiment = "positive";
      } else if (review.rating <= 2) {
        sentiment = "negative";
      }

      // Check each category
      Object.entries(CATEGORY_KEYWORDS).forEach(
        ([categoryName, categoryData]) => {
          const keywordMatches = categoryData.keywords.filter((keyword) =>
            combinedText.includes(keyword.toLowerCase())
          );

          if (keywordMatches.length > 0) {
            // Add to category stats
            categoryStats[categoryName].total_reviews++;
            categoryStats[categoryName][sentiment]++;

            // Add to categorized reviews
            if (!categorizedReviews[categoryName]) {
              categorizedReviews[categoryName] = [];
            }
            categorizedReviews[categoryName].push({
              id: review.id,
              text: review.text,
              title: review.title,
              rating: review.rating,
              sentiment: sentiment,
              keywords_found: keywordMatches,
            });
          }
        }
      );
    });

    // Calculate percentages
    Object.keys(categoryStats).forEach((category) => {
      const stats = categoryStats[category];
      if (stats.total_reviews > 0) {
        stats.positive_percentage = Math.round(
          (stats.positive / stats.total_reviews) * 100
        );
        stats.negative_percentage = Math.round(
          (stats.negative / stats.total_reviews) * 100
        );
        stats.neutral_percentage = Math.round(
          (stats.neutral / stats.total_reviews) * 100
        );
      }
    });

    // Filter out categories with no reviews
    const filteredCategories = {};
    Object.entries(categoryStats).forEach(([category, stats]) => {
      if (stats.total_reviews > 0) {
        filteredCategories[category] = stats;
      }
    });

    res.json({
      success: true,
      data: {
        product_id: productId,
        product_name: product.name,
        total_reviews: reviews.length,
        categories: filteredCategories,
        categorized_reviews: categorizedReviews,
        metadata: {
          categorization_date: new Date().toISOString(),
          categories_analyzed: Object.keys(filteredCategories).length,
        },
      },
    });
  } catch (error) {
    logger.error(`❌ Error getting categories: ${error.message}`, {
      stack: error.stack,
    });
    res.status(500).json({
      error: "Failed to get categories",
      code: "CATEGORIES_ERROR",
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

    // Get reviews for this category
    const reviews = await Review.findAll({
      where: {
        product_id: productId,
        moderation_status: "approved",
      },
      order: [["review_date", "DESC"]],
    });

    const categoryData = CATEGORY_KEYWORDS[category];
    if (!categoryData) {
      return res.status(404).json({
        error: "Category not found",
        code: "CATEGORY_NOT_FOUND",
      });
    }

    // Filter reviews for this category
    const categoryReviews = reviews.filter((review) => {
      const text = (review.text || "").toLowerCase();
      const title = (review.title || "").toLowerCase();
      const combinedText = `${text} ${title}`;

      return categoryData.keywords.some((keyword) =>
        combinedText.includes(keyword.toLowerCase())
      );
    });

    // Calculate sentiment breakdown
    let positive = 0,
      negative = 0,
      neutral = 0;
    categoryReviews.forEach((review) => {
      let sentiment = "neutral";
      if (review.ai_sentiment) {
        sentiment = review.ai_sentiment;
      } else if (review.rating >= 4) {
        sentiment = "positive";
      } else if (review.rating <= 2) {
        sentiment = "negative";
      }

      if (sentiment === "positive") positive++;
      else if (sentiment === "negative") negative++;
      else neutral++;
    });

    const total = categoryReviews.length;

    res.json({
      success: true,
      data: {
        product_id: productId,
        product_name: product.name,
        category: category,
        description: categoryData.description,
        total_reviews: total,
        positive: positive,
        negative: negative,
        neutral: neutral,
        positive_percentage:
          total > 0 ? Math.round((positive / total) * 100) : 0,
        negative_percentage:
          total > 0 ? Math.round((negative / total) * 100) : 0,
        neutral_percentage: total > 0 ? Math.round((neutral / total) * 100) : 0,
        reviews: categoryReviews.map((review) => ({
          id: review.id,
          text: review.text,
          title: review.title,
          rating: review.rating,
          sentiment:
            review.ai_sentiment ||
            (review.rating >= 4
              ? "positive"
              : review.rating <= 2
              ? "negative"
              : "neutral"),
          review_date: review.review_date,
        })),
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

module.exports = router;
