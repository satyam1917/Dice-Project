const winston = require("winston");
const { Review, Product, ReviewSummary, ReviewTheme } = require("../models");
const geminiClient = require("../ai/geminiClient");

const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

class AmazonStyleReviewService {
  constructor() {
    this.reviewCategories = {
      "Quality": {
        keywords: ["quality", "build", "material", "durable", "solid", "cheap", "flimsy", "sturdy"],
        description: "Product build quality and materials"
      },
      "Performance": {
        keywords: ["performance", "speed", "fast", "slow", "efficient", "powerful", "works", "function"],
        description: "How well the product performs its intended function"
      },
      "Value for Money": {
        keywords: ["price", "value", "worth", "expensive", "cheap", "budget", "affordable", "overpriced"],
        description: "Price-to-value ratio and cost effectiveness"
      },
      "Ease of Use": {
        keywords: ["easy", "simple", "difficult", "complicated", "user-friendly", "setup", "install"],
        description: "How easy the product is to use and set up"
      },
      "Design & Style": {
        keywords: ["design", "look", "style", "beautiful", "ugly", "color", "size", "appearance"],
        description: "Visual appeal and design aesthetics"
      },
      "Customer Service": {
        keywords: ["service", "support", "help", "return", "refund", "warranty", "delivery"],
        description: "Customer support and service experience"
      },
      "Delivery & Shipping": {
        keywords: ["delivery", "shipping", "fast", "slow", "packaging", "arrived", "damaged"],
        description: "Delivery experience and packaging"
      },
      "Battery Life": {
        keywords: ["battery", "charge", "power", "lasts", "drain", "endurance", "charging"],
        description: "Battery performance and charging"
      },
      "Comfort & Fit": {
        keywords: ["comfortable", "comfort", "fit", "size", "tight", "loose", "wear", "ergonomic"],
        description: "Comfort level and fit"
      },
      "Features": {
        keywords: ["feature", "function", "option", "setting", "capability", "specification"],
        description: "Product features and specifications"
      }
    };

    logger.info("🏪 Amazon-Style Review Service initialized");
  }

  async categorizeReviews(productId, options = {}) {
    try {
      const reviews = await Review.findAll({
        where: { 
          product_id: productId,
          moderation_status: "approved"
        },
        order: [["review_date", "DESC"]]
      });

      if (reviews.length === 0) {
        return {
          success: true,
          categories: {},
          summary: "No reviews found for this product"
        };
      }

      // Use simple keyword-based categorization instead of AI
      const categorizedReviews = this.performSimpleCategorization(reviews);
      const categoryStats = this.calculateCategoryStats(categorizedReviews);
      const sentimentBreakdown = this.calculateSentimentBreakdown(categorizedReviews);

      // Save categorized data
      await this.saveCategorizedData(productId, categorizedReviews, categoryStats);

      return {
        success: true,
        product_id: productId,
        total_reviews: reviews.length,
        categories: categoryStats,
        sentiment_breakdown: sentimentBreakdown,
        categorized_reviews: categorizedReviews,
        metadata: {
          categorization_date: new Date().toISOString(),
          categories_analyzed: Object.keys(categoryStats).length
        }
      };

    } catch (error) {
      logger.error(`❌ Error categorizing reviews: ${error.message}`, { stack: error.stack });
      throw error;
    }
  }

  performSimpleCategorization(reviews) {
    const categorizedReviews = {};

    for (const review of reviews) {
      const text = (review.text || '').toLowerCase();
      const title = (review.title || '').toLowerCase();
      const combinedText = `${text} ${title}`;

      // Initialize categories for this review
      const reviewCategories = [];

      // Check each category
      for (const [categoryName, categoryData] of Object.entries(this.categories)) {
        const keywordMatches = categoryData.keywords.filter(keyword => 
          combinedText.includes(keyword.toLowerCase())
        );

        if (keywordMatches.length > 0) {
          reviewCategories.push({
            category: categoryName,
            keywords_found: keywordMatches,
            confidence: Math.min(keywordMatches.length / categoryData.keywords.length, 1)
          });
        }
      }

      // If no categories found, assign to "General"
      if (reviewCategories.length === 0) {
        reviewCategories.push({
          category: "General",
          keywords_found: [],
          confidence: 0.5
        });
      }

      // Add to categorized reviews
      categorizedReviews[review.id] = {
        ...review.toJSON(),
        categories: reviewCategories,
        primary_category: reviewCategories[0].category
      };
    }

    return categorizedReviews;
  }

  async categorizeReviewsByTheme(reviews) {
    const categorizedReviews = {};

    for (const review of reviews) {
      const categories = await this.analyzeReviewCategories(review);
      
      for (const category of categories) {
        if (!categorizedReviews[category]) {
          categorizedReviews[category] = {
            positive: [],
            negative: [],
            neutral: []
          };
        }
        
        const sentiment = this.determineSentiment(review);
        categorizedReviews[category][sentiment].push({
          id: review.id,
          text: review.text,
          title: review.title,
          rating: review.rating,
          language: review.language,
          review_date: review.review_date,
          helpful_votes: review.helpful_votes || 0
        });
      }
    }

    return categorizedReviews;
  }

  async analyzeReviewCategories(review) {
    try {
      const prompt = `Analyze this product review and identify which of these categories it mentions:

Categories: ${Object.keys(this.reviewCategories).join(", ")}

Review Text: "${review.text}"
Review Title: "${review.title || ""}"

Instructions:
- Return only the category names that are mentioned in the review
- Be specific - only include categories that are actually discussed
- Consider both positive and negative mentions
- Return as a JSON array: ["Category1", "Category2"]

Categories mentioned:`;

      const response = await geminiClient.model.generateContent(prompt);
      const responseText = response.response.text().trim();
      
      try {
        const categories = JSON.parse(responseText);
        return Array.isArray(categories) ? categories : [];
      } catch (parseError) {
        // Fallback to keyword matching
        return this.keywordBasedCategorization(review);
      }
      
    } catch (error) {
      logger.error(`❌ Error analyzing review categories: ${error.message}`);
      return this.keywordBasedCategorization(review);
    }
  }

  keywordBasedCategorization(review) {
    const text = `${review.text} ${review.title || ""}`.toLowerCase();
    const categories = [];

    for (const [category, data] of Object.entries(this.reviewCategories)) {
      const hasKeyword = data.keywords.some(keyword => 
        text.includes(keyword.toLowerCase())
      );
      
      if (hasKeyword) {
        categories.push(category);
      }
    }

    return categories.length > 0 ? categories : ["General"];
  }

  determineSentiment(review) {
    if (review.ai_sentiment) {
      return review.ai_sentiment;
    }
    
    // Fallback to rating-based sentiment
    if (review.rating >= 4) return "positive";
    if (review.rating <= 2) return "negative";
    return "neutral";
  }

  calculateCategoryStats(categorizedReviews) {
    const stats = {};

    // Handle the new format from performSimpleCategorization
    if (typeof categorizedReviews === 'object' && !Array.isArray(categorizedReviews)) {
      const categoryCount = {};
      
      // Count reviews by category and sentiment
      Object.values(categorizedReviews).forEach(review => {
        const primaryCategory = review.primary_category || 'General';
        const sentiment = this.determineSentiment(review);
        
        if (!categoryCount[primaryCategory]) {
          categoryCount[primaryCategory] = { positive: 0, negative: 0, neutral: 0 };
        }
        
        categoryCount[primaryCategory][sentiment]++;
      });

      // Convert to stats format
      for (const [category, counts] of Object.entries(categoryCount)) {
        const total = counts.positive + counts.negative + counts.neutral;
        
        if (total > 0) {
          stats[category] = {
            total_reviews: total,
            positive: counts.positive,
            negative: counts.negative,
            neutral: counts.neutral,
            positive_percentage: Math.round((counts.positive / total) * 100),
            negative_percentage: Math.round((counts.negative / total) * 100),
            neutral_percentage: Math.round((counts.neutral / total) * 100),
            description: this.categories[category]?.description || "General category"
          };
        }
      }
    } else {
      // Handle old format for backward compatibility
      for (const [category, reviews] of Object.entries(categorizedReviews)) {
        const total = reviews.positive.length + reviews.negative.length + reviews.neutral.length;
        
        if (total > 0) {
          stats[category] = {
            total_reviews: total,
            positive: reviews.positive.length,
            negative: reviews.negative.length,
            neutral: reviews.neutral.length,
            positive_percentage: Math.round((reviews.positive.length / total) * 100),
            negative_percentage: Math.round((reviews.negative.length / total) * 100),
            neutral_percentage: Math.round((reviews.neutral.length / total) * 100),
            description: this.categories[category]?.description || "General category"
          };
        }
      }
    }

    return stats;
  }

  calculateSentimentBreakdown(categorizedReviews) {
    let totalPositive = 0;
    let totalNegative = 0;
    let totalNeutral = 0;

    // Handle the new format from performSimpleCategorization
    if (typeof categorizedReviews === 'object' && !Array.isArray(categorizedReviews)) {
      Object.values(categorizedReviews).forEach(review => {
        const sentiment = this.determineSentiment(review);
        
        if (sentiment === 'positive') totalPositive++;
        else if (sentiment === 'negative') totalNegative++;
        else totalNeutral++;
      });
    } else {
      // Handle old format for backward compatibility
      for (const reviews of Object.values(categorizedReviews)) {
        totalPositive += reviews.positive.length;
        totalNegative += reviews.negative.length;
        totalNeutral += reviews.neutral.length;
      }
    }

    const total = totalPositive + totalNegative + totalNeutral;

    return {
      total_reviews: total,
      positive: totalPositive,
      negative: totalNegative,
      neutral: totalNeutral,
      positive_percentage: total > 0 ? Math.round((totalPositive / total) * 100) : 0,
      negative_percentage: total > 0 ? Math.round((totalNegative / total) * 100) : 0,
      neutral_percentage: total > 0 ? Math.round((totalNeutral / total) * 100) : 0
    };
  }

  async saveCategorizedData(productId, categorizedReviews, categoryStats) {
    try {
      // Save or update review summary
      await ReviewSummary.upsert({
        product_id: productId,
        total_reviews: Object.values(categoryStats).reduce((sum, cat) => sum + cat.total_reviews, 0),
        average_rating: await this.calculateAverageRating(productId),
        sentiment_breakdown: this.calculateSentimentBreakdown(categorizedReviews),
        category_breakdown: categoryStats,
        updated_at: new Date()
      });

      // Save individual themes
      for (const [category, stats] of Object.entries(categoryStats)) {
        await ReviewTheme.upsert({
          product_id: productId,
          theme_name: category,
          theme_description: this.reviewCategories[category]?.description || "General category",
          total_mentions: stats.total_reviews,
          positive_mentions: stats.positive,
          negative_mentions: stats.negative,
          neutral_mentions: stats.neutral,
          positive_percentage: stats.positive_percentage,
          negative_percentage: stats.negative_percentage,
          last_updated: new Date()
        });
      }

      logger.info(`✅ Saved categorized data for product ${productId}`);
      
    } catch (error) {
      logger.error(`❌ Error saving categorized data: ${error.message}`, { stack: error.stack });
    }
  }

  async calculateAverageRating(productId) {
    try {
      const result = await Review.findOne({
        where: { product_id: productId },
        attributes: [
          [require("sequelize").fn("AVG", require("sequelize").col("rating")), "avgRating"]
        ],
        raw: true
      });

      return parseFloat(result.avgRating || 0).toFixed(1);
    } catch (error) {
      logger.error(`❌ Error calculating average rating: ${error.message}`);
      return "0.0";
    }
  }

  async getCategoryInsights(productId, category) {
    try {
      const theme = await ReviewTheme.findOne({
        where: { 
          product_id: productId,
          theme_name: category
        }
      });

      if (!theme) {
        return {
          success: false,
          message: "Category not found"
        };
      }

      // Get sample reviews for this category
      const reviews = await Review.findAll({
        where: { 
          product_id: productId,
          moderation_status: "approved"
        },
        order: [["review_date", "DESC"]],
        limit: 10
      });

      const categoryReviews = [];
      for (const review of reviews) {
        const categories = await this.analyzeReviewCategories(review);
        if (categories.includes(category)) {
          categoryReviews.push({
            id: review.id,
            text: review.text,
            title: review.title,
            rating: review.rating,
            language: review.language,
            sentiment: this.determineSentiment(review),
            review_date: review.review_date
          });
        }
      }

      return {
        success: true,
        category: category,
        theme_data: theme,
        sample_reviews: categoryReviews,
        insights: {
          most_mentioned_aspect: this.getMostMentionedAspect(categoryReviews),
          common_issues: this.getCommonIssues(categoryReviews),
          improvement_suggestions: this.getImprovementSuggestions(theme, categoryReviews)
        }
      };

    } catch (error) {
      logger.error(`❌ Error getting category insights: ${error.message}`, { stack: error.stack });
      throw error;
    }
  }

  getMostMentionedAspect(reviews) {
    // Simple keyword extraction for most mentioned aspects
    const keywords = {};
    const commonWords = ["the", "and", "or", "but", "in", "on", "at", "to", "for", "of", "with", "by", "is", "are", "was", "were", "be", "been", "have", "has", "had", "do", "does", "did", "will", "would", "could", "should", "may", "might", "can", "this", "that", "these", "those", "a", "an"];
    
    reviews.forEach(review => {
      const words = review.text.toLowerCase().split(/\W+/)
        .filter(word => word.length > 3 && !commonWords.includes(word));
      
      words.forEach(word => {
        keywords[word] = (keywords[word] || 0) + 1;
      });
    });

    const sortedKeywords = Object.entries(keywords)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);

    return sortedKeywords.map(([word, count]) => ({ word, count }));
  }

  getCommonIssues(reviews) {
    const negativeReviews = reviews.filter(r => r.sentiment === "negative" || r.rating <= 2);
    
    if (negativeReviews.length === 0) {
      return ["No major issues reported"];
    }

    // Extract common complaint patterns
    const issues = [];
    const issuePatterns = [
      /not working/gi,
      /broken/gi,
      /defective/gi,
      /poor quality/gi,
      /disappointed/gi,
      /waste of money/gi,
      /return/gi,
      /refund/gi
    ];

    issuePatterns.forEach(pattern => {
      const matches = negativeReviews.filter(r => pattern.test(r.text));
      if (matches.length > 0) {
        issues.push({
          pattern: pattern.source,
          count: matches.length,
          percentage: Math.round((matches.length / negativeReviews.length) * 100)
        });
      }
    });

    return issues.length > 0 ? issues : ["Various quality issues reported"];
  }

  getImprovementSuggestions(theme, reviews) {
    const suggestions = [];
    
    if (theme.negative_percentage > 50) {
      suggestions.push(`Focus on improving ${theme.theme_name.toLowerCase()} - ${theme.negative_percentage}% negative feedback`);
    }
    
    if (theme.positive_percentage > 80) {
      suggestions.push(`Maintain current ${theme.theme_name.toLowerCase()} standards - high customer satisfaction`);
    }
    
    if (theme.total_mentions < 5) {
      suggestions.push(`Gather more feedback on ${theme.theme_name.toLowerCase()} for better insights`);
    }

    return suggestions.length > 0 ? suggestions : ["Continue monitoring customer feedback"];
  }

  getAvailableCategories() {
    return Object.keys(this.reviewCategories).map(category => ({
      name: category,
      description: this.reviewCategories[category].description,
      keywords: this.reviewCategories[category].keywords
    }));
  }
}

module.exports = new AmazonStyleReviewService();
