const winston = require("winston");
const geminiClient = require("../ai/geminiClient");
const { Review, ReviewTheme, Product } = require("../models");

// Configure logger
const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

/**
 * Advanced Review Classifier and Categorization System
 *
 * This service provides comprehensive review analysis including:
 * - Keyword extraction and categorization
 * - Broad topic identification
 * - Sentiment analysis per category
 * - Search functionality
 * - Language detection and translation support
 */
class AdvancedReviewClassifier {
  constructor() {
    this.categoryKeywords = {
      "Product Quality": {
        keywords: [
          "quality",
          "build",
          "material",
          "durable",
          "sturdy",
          "solid",
          "premium",
          "cheap",
          "flimsy",
          "break",
          "crack",
        ],
        subcategories: [
          "Build Quality",
          "Material Quality",
          "Durability",
          "Craftsmanship",
        ],
      },
      "Design & Appearance": {
        keywords: [
          "design",
          "look",
          "appearance",
          "style",
          "color",
          "beautiful",
          "ugly",
          "attractive",
          "fashionable",
          "trendy",
        ],
        subcategories: [
          "Visual Appeal",
          "Color Accuracy",
          "Style",
          "Aesthetics",
        ],
      },
      "Value for Money": {
        keywords: [
          "price",
          "value",
          "worth",
          "expensive",
          "cheap",
          "affordable",
          "budget",
          "cost",
          "money",
          "deal",
        ],
        subcategories: [
          "Pricing",
          "Value Proposition",
          "Cost Effectiveness",
          "Budget Friendliness",
        ],
      },
      "Delivery & Shipping": {
        keywords: [
          "delivery",
          "shipping",
          "fast",
          "slow",
          "packaging",
          "arrived",
          "late",
          "early",
          "damaged",
          "intact",
        ],
        subcategories: [
          "Delivery Speed",
          "Packaging Quality",
          "Shipping Experience",
          "Delivery Condition",
        ],
      },
      "Customer Service": {
        keywords: [
          "service",
          "support",
          "help",
          "response",
          "friendly",
          "rude",
          "helpful",
          "unhelpful",
          "complaint",
          "refund",
        ],
        subcategories: [
          "Response Time",
          "Helpfulness",
          "Problem Resolution",
          "Communication",
        ],
      },
      "Sizing & Fit": {
        keywords: [
          "size",
          "fit",
          "small",
          "large",
          "tight",
          "loose",
          "perfect",
          "measurement",
          "dimension",
          "proportion",
        ],
        subcategories: [
          "Size Accuracy",
          "Fit Quality",
          "Sizing Guide",
          "Comfort",
        ],
      },
      Functionality: {
        keywords: [
          "work",
          "function",
          "feature",
          "performance",
          "efficient",
          "effective",
          "useful",
          "useless",
          "broken",
          "working",
        ],
        subcategories: [
          "Feature Performance",
          "Ease of Use",
          "Reliability",
          "Functionality",
        ],
      },
      "User Experience": {
        keywords: [
          "experience",
          "satisfied",
          "happy",
          "disappointed",
          "pleased",
          "frustrated",
          "enjoy",
          "hate",
          "love",
          "recommend",
        ],
        subcategories: [
          "Overall Satisfaction",
          "Ease of Use",
          "Enjoyment",
          "Recommendation Likelihood",
        ],
      },
    };

    this.sentimentIndicators = {
      positive: [
        "excellent",
        "amazing",
        "perfect",
        "love",
        "great",
        "wonderful",
        "fantastic",
        "outstanding",
        "brilliant",
        "superb",
      ],
      negative: [
        "terrible",
        "awful",
        "horrible",
        "hate",
        "worst",
        "disappointed",
        "frustrated",
        "angry",
        "useless",
        "waste",
      ],
      neutral: [
        "okay",
        "average",
        "decent",
        "fine",
        "acceptable",
        "normal",
        "standard",
        "regular",
        "typical",
        "moderate",
      ],
    };

    logger.info("🔍 Advanced Review Classifier initialized");
  }

  /**
   * Classify and analyze reviews with comprehensive categorization
   */
  async classifyReviews(reviews, productInfo = {}) {
    try {
      logger.info(
        `🔍 Starting advanced classification for ${reviews.length} reviews`
      );

      const classificationResults = {
        overall_summary: {},
        category_analysis: {},
        keyword_extraction: {},
        sentiment_by_category: {},
        searchable_insights: {},
        language_analysis: {},
        processing_metadata: {
          total_reviews: reviews.length,
          processed_at: new Date().toISOString(),
          classifier_version: "2.0",
        },
      };

      // Process each review individually
      const reviewClassifications = await Promise.all(
        reviews.map((review) =>
          this.classifyIndividualReview(review, productInfo)
        )
      );

      // Aggregate results
      classificationResults.overall_summary = this.aggregateOverallSummary(
        reviewClassifications
      );
      classificationResults.category_analysis = this.aggregateCategoryAnalysis(
        reviewClassifications
      );
      classificationResults.keyword_extraction = this.extractTopKeywords(
        reviewClassifications
      );
      classificationResults.sentiment_by_category =
        this.analyzeSentimentByCategory(reviewClassifications);
      classificationResults.searchable_insights =
        this.generateSearchableInsights(reviewClassifications);
      classificationResults.language_analysis = this.analyzeLanguages(
        reviewClassifications
      );

      logger.info("✅ Advanced classification completed successfully");
      return classificationResults;
    } catch (error) {
      logger.error("❌ Error in advanced classification:", error);
      throw error;
    }
  }

  /**
   * Classify individual review with detailed analysis
   */
  async classifyIndividualReview(review, productInfo) {
    try {
      const text = review.text.toLowerCase();
      const classification = {
        review_id: review.id,
        rating: review.rating,
        categories_detected: [],
        keywords_found: [],
        sentiment_by_category: {},
        language_detected: review.language || "en",
        confidence_scores: {},
        searchable_terms: [],
      };

      // Detect categories and extract keywords
      for (const [category, config] of Object.entries(this.categoryKeywords)) {
        const categoryKeywords = config.keywords;
        const foundKeywords = categoryKeywords.filter((keyword) =>
          text.includes(keyword)
        );

        if (foundKeywords.length > 0) {
          classification.categories_detected.push(category);
          classification.keywords_found.push(...foundKeywords);

          // Analyze sentiment for this category
          const categorySentiment = this.analyzeCategorySentiment(
            text,
            foundKeywords,
            category
          );
          classification.sentiment_by_category[category] = categorySentiment;
          classification.confidence_scores[category] =
            this.calculateConfidenceScore(foundKeywords, categorySentiment);
        }
      }

      // Extract additional searchable terms
      classification.searchable_terms = this.extractSearchableTerms(
        text,
        productInfo
      );

      // Detect language if not specified
      if (!review.language || review.language === "en") {
        classification.language_detected = await this.detectLanguage(text);
      }

      return classification;
    } catch (error) {
      logger.error(`❌ Error classifying review ${review.id}:`, error);
      return {
        review_id: review.id,
        rating: review.rating,
        categories_detected: [],
        keywords_found: [],
        sentiment_by_category: {},
        language_detected: "en",
        confidence_scores: {},
        searchable_terms: [],
        error: error.message,
      };
    }
  }

  /**
   * Analyze sentiment for a specific category
   */
  analyzeCategorySentiment(text, keywords, category) {
    const positiveCount = this.sentimentIndicators.positive.filter((word) =>
      text.includes(word)
    ).length;
    const negativeCount = this.sentimentIndicators.negative.filter((word) =>
      text.includes(word)
    ).length;
    const neutralCount = this.sentimentIndicators.neutral.filter((word) =>
      text.includes(word)
    ).length;

    // Additional category-specific sentiment analysis
    const categoryPositiveWords = this.getCategoryPositiveWords(category);
    const categoryNegativeWords = this.getCategoryNegativeWords(category);

    const categoryPositiveCount = categoryPositiveWords.filter((word) =>
      text.includes(word)
    ).length;
    const categoryNegativeCount = categoryNegativeWords.filter((word) =>
      text.includes(word)
    ).length;

    const totalPositive = positiveCount + categoryPositiveCount;
    const totalNegative = negativeCount + categoryNegativeCount;
    const totalNeutral = neutralCount;

    const total = totalPositive + totalNegative + totalNeutral;

    if (total === 0) {
      return {
        sentiment: "neutral",
        confidence: 0.5,
        distribution: { positive: 0, negative: 0, neutral: 100 },
      };
    }

    const positivePercent = (totalPositive / total) * 100;
    const negativePercent = (totalNegative / total) * 100;
    const neutralPercent = (totalNeutral / total) * 100;

    let sentiment = "neutral";
    let confidence = 0.5;

    if (positivePercent > 60) {
      sentiment = "positive";
      confidence = Math.min(positivePercent / 100, 0.95);
    } else if (negativePercent > 60) {
      sentiment = "negative";
      confidence = Math.min(negativePercent / 100, 0.95);
    } else {
      confidence = Math.max(
        0.3,
        1 - Math.abs(positivePercent - negativePercent) / 100
      );
    }

    return {
      sentiment,
      confidence,
      distribution: {
        positive: Math.round(positivePercent),
        negative: Math.round(negativePercent),
        neutral: Math.round(neutralPercent),
      },
      keyword_matches: {
        positive: totalPositive,
        negative: totalNegative,
        neutral: totalNeutral,
      },
    };
  }

  /**
   * Extract searchable terms from review text
   */
  extractSearchableTerms(text, productInfo) {
    const terms = [];

    // Extract product-specific terms
    if (productInfo.category) {
      terms.push(productInfo.category.toLowerCase());
    }
    if (productInfo.brand) {
      terms.push(productInfo.brand.toLowerCase());
    }

    // Extract common product features
    const featurePatterns = [
      /\b(\w+)\s+(quality|design|color|size|fit|material|build)\b/g,
      /\b(excellent|good|bad|terrible|amazing|awful)\s+(\w+)\b/g,
      /\b(\w+)\s+(works|doesn't work|functions|broken)\b/g,
    ];

    featurePatterns.forEach((pattern) => {
      const matches = text.match(pattern);
      if (matches) {
        terms.push(...matches.map((match) => match.toLowerCase().trim()));
      }
    });

    // Extract quoted phrases (often important features)
    const quotedPhrases = text.match(/"([^"]+)"/g);
    if (quotedPhrases) {
      terms.push(
        ...quotedPhrases.map((phrase) => phrase.replace(/"/g, "").toLowerCase())
      );
    }

    return [...new Set(terms)]; // Remove duplicates
  }

  /**
   * Detect language of review text
   */
  async detectLanguage(text) {
    try {
      // Simple language detection based on character patterns
      const hindiPattern = /[\u0900-\u097F]/;
      const bengaliPattern = /[\u0980-\u09FF]/;
      const tamilPattern = /[\u0B80-\u0BFF]/;
      const teluguPattern = /[\u0C00-\u0C7F]/;
      const malayalamPattern = /[\u0D00-\u0D7F]/;
      const kannadaPattern = /[\u0C80-\u0CFF]/;
      const gujaratiPattern = /[\u0A80-\u0AFF]/;
      const marathiPattern = /[\u0900-\u097F]/; // Same as Hindi
      const punjabiPattern = /[\u0A00-\u0A7F]/;

      if (hindiPattern.test(text)) return "hi";
      if (bengaliPattern.test(text)) return "bn";
      if (tamilPattern.test(text)) return "ta";
      if (teluguPattern.test(text)) return "te";
      if (malayalamPattern.test(text)) return "ml";
      if (kannadaPattern.test(text)) return "kn";
      if (gujaratiPattern.test(text)) return "gu";
      if (marathiPattern.test(text)) return "mr";
      if (punjabiPattern.test(text)) return "pa";

      return "en"; // Default to English
    } catch (error) {
      logger.error("Error detecting language:", error);
      return "en";
    }
  }

  /**
   * Search reviews based on keywords and features
   */
  async searchReviews(productId, searchQuery, filters = {}) {
    try {
      logger.info(
        `🔍 Searching reviews for product ${productId} with query: "${searchQuery}"`
      );

      const whereClause = {
        moderation_status: ["approved", "pending"],
        is_spam: false,
        is_inappropriate: false,
      };

      // Only add product_id filter if provided
      if (productId && productId !== "undefined") {
        whereClause.product_id = productId;
      }

      // Apply filters
      if (filters.rating) {
        whereClause.rating = filters.rating;
      }
      if (filters.sentiment) {
        whereClause.ai_sentiment = filters.sentiment;
      }
      if (filters.language) {
        whereClause.language = filters.language;
      }
      if (filters.verified_only) {
        whereClause.verified_purchase = true;
      }

      // Get all reviews for the product
      const reviews = await Review.findAll({
        where: whereClause,
        order: [["review_date", "DESC"]],
      });

      logger.info(`📊 Found ${reviews.length} reviews in database`);

      // Perform text-based search
      const searchResults = this.performTextSearch(
        reviews,
        searchQuery,
        filters
      );

      logger.info(
        `🔍 Search returned ${searchResults.length} matching reviews`
      );

      // Categorize search results
      const categorizedResults = this.categorizeSearchResults(
        searchResults,
        searchQuery
      );

      return {
        query: searchQuery,
        results: searchResults,
        total_matches: searchResults.length,
        categorized_results: categorizedResults,
        search_metadata: {
          search_performed_at: new Date().toISOString(),
          filters_applied: filters,
          search_algorithm: "hybrid_keyword_semantic",
        },
      };
    } catch (error) {
      logger.error("❌ Error searching reviews:", error);
      throw error;
    }
  }

  /**
   * Perform text-based search on reviews
   */
  performTextSearch(reviews, searchQuery, filters) {
    const query = searchQuery.toLowerCase();
    const queryWords = query.split(/\s+/);

    return reviews.filter((review) => {
      const text = review.text.toLowerCase();
      const title = (review.title || "").toLowerCase();

      // Check for exact phrase match
      if (text.includes(query)) {
        return true;
      }

      // Check for individual word matches
      const wordMatches = queryWords.filter(
        (word) => text.includes(word) || title.includes(word)
      ).length;

      // Check AI themes
      const themeMatches = (review.ai_themes || []).some((theme) =>
        theme.toLowerCase().includes(query)
      );

      // Check searchable terms (if available)
      const searchableTerms = review.metadata?.searchable_terms || [];
      const termMatches = searchableTerms.some((term) => term.includes(query));

      return (
        wordMatches >= Math.ceil(queryWords.length * 0.6) ||
        themeMatches ||
        termMatches
      );
    });
  }

  /**
   * Categorize search results by relevance and category
   */
  categorizeSearchResults(searchResults, searchQuery) {
    const categories = {};

    searchResults.forEach((review) => {
      // Determine which categories this review matches
      const matchingCategories = this.findMatchingCategories(
        review.text,
        searchQuery
      );

      matchingCategories.forEach((category) => {
        if (!categories[category]) {
          categories[category] = {
            category_name: category,
            reviews: [],
            positive_count: 0,
            negative_count: 0,
            neutral_count: 0,
            average_rating: 0,
          };
        }

        categories[category].reviews.push({
          id: review.id,
          text: review.text,
          rating: review.rating,
          sentiment: review.ai_sentiment,
          confidence: review.ai_sentiment_confidence,
        });

        // Count sentiments
        if (review.ai_sentiment === "positive") {
          categories[category].positive_count++;
        } else if (review.ai_sentiment === "negative") {
          categories[category].negative_count++;
        } else {
          categories[category].neutral_count++;
        }
      });
    });

    // Calculate average ratings for each category
    Object.values(categories).forEach((category) => {
      if (category.reviews.length > 0) {
        const totalRating = category.reviews.reduce(
          (sum, review) => sum + review.rating,
          0
        );
        category.average_rating =
          Math.round((totalRating / category.reviews.length) * 10) / 10;
      }
    });

    return categories;
  }

  /**
   * Find categories that match the search query
   */
  findMatchingCategories(text, searchQuery) {
    const query = searchQuery.toLowerCase();
    const matchingCategories = [];

    for (const [category, config] of Object.entries(this.categoryKeywords)) {
      const categoryKeywords = config.keywords;
      const hasKeywordMatch = categoryKeywords.some(
        (keyword) => text.includes(keyword) || query.includes(keyword)
      );

      if (hasKeywordMatch) {
        matchingCategories.push(category);
      }
    }

    return matchingCategories;
  }

  // Helper methods for aggregation and analysis

  aggregateOverallSummary(reviewClassifications) {
    const totalReviews = reviewClassifications.length;
    const categories = {};
    const allKeywords = [];
    const languageDistribution = {};

    reviewClassifications.forEach((classification) => {
      // Count categories
      classification.categories_detected.forEach((category) => {
        categories[category] = (categories[category] || 0) + 1;
      });

      // Collect keywords
      allKeywords.push(...classification.keywords_found);

      // Count languages
      const lang = classification.language_detected;
      languageDistribution[lang] = (languageDistribution[lang] || 0) + 1;
    });

    // Get top categories
    const topCategories = Object.entries(categories)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([category, count]) => ({
        category,
        count,
        percentage: Math.round((count / totalReviews) * 100),
      }));

    // Get top keywords
    const keywordCounts = {};
    allKeywords.forEach((keyword) => {
      keywordCounts[keyword] = (keywordCounts[keyword] || 0) + 1;
    });

    const topKeywords = Object.entries(keywordCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([keyword, count]) => ({
        keyword,
        count,
        percentage: Math.round((count / totalReviews) * 100),
      }));

    return {
      total_reviews: totalReviews,
      top_categories: topCategories,
      top_keywords: topKeywords,
      language_distribution: languageDistribution,
      most_discussed_topics: topCategories.slice(0, 3),
    };
  }

  aggregateCategoryAnalysis(reviewClassifications) {
    const categoryAnalysis = {};

    reviewClassifications.forEach((classification) => {
      Object.entries(classification.sentiment_by_category).forEach(
        ([category, sentiment]) => {
          if (!categoryAnalysis[category]) {
            categoryAnalysis[category] = {
              total_mentions: 0,
              positive_mentions: 0,
              negative_mentions: 0,
              neutral_mentions: 0,
              average_confidence: 0,
              confidence_scores: [],
            };
          }

          const analysis = categoryAnalysis[category];
          analysis.total_mentions++;

          if (sentiment.sentiment === "positive") {
            analysis.positive_mentions++;
          } else if (sentiment.sentiment === "negative") {
            analysis.negative_mentions++;
          } else {
            analysis.neutral_mentions++;
          }

          analysis.confidence_scores.push(sentiment.confidence);
        }
      );
    });

    // Calculate averages and percentages
    Object.values(categoryAnalysis).forEach((analysis) => {
      analysis.positive_percentage = Math.round(
        (analysis.positive_mentions / analysis.total_mentions) * 100
      );
      analysis.negative_percentage = Math.round(
        (analysis.negative_mentions / analysis.total_mentions) * 100
      );
      analysis.neutral_percentage = Math.round(
        (analysis.neutral_mentions / analysis.total_mentions) * 100
      );
      analysis.average_confidence =
        analysis.confidence_scores.length > 0
          ? Math.round(
              (analysis.confidence_scores.reduce((a, b) => a + b, 0) /
                analysis.confidence_scores.length) *
                100
            ) / 100
          : 0;
    });

    return categoryAnalysis;
  }

  extractTopKeywords(reviewClassifications) {
    const allKeywords = [];
    reviewClassifications.forEach((classification) => {
      allKeywords.push(...classification.keywords_found);
    });

    const keywordCounts = {};
    allKeywords.forEach((keyword) => {
      keywordCounts[keyword] = (keywordCounts[keyword] || 0) + 1;
    });

    return Object.entries(keywordCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 20)
      .map(([keyword, count]) => ({ keyword, count }));
  }

  analyzeSentimentByCategory(reviewClassifications) {
    const sentimentByCategory = {};

    reviewClassifications.forEach((classification) => {
      Object.entries(classification.sentiment_by_category).forEach(
        ([category, sentiment]) => {
          if (!sentimentByCategory[category]) {
            sentimentByCategory[category] = {
              positive: 0,
              negative: 0,
              neutral: 0,
              total: 0,
            };
          }

          const categorySentiment = sentimentByCategory[category];
          categorySentiment.total++;

          if (sentiment.sentiment === "positive") {
            categorySentiment.positive++;
          } else if (sentiment.sentiment === "negative") {
            categorySentiment.negative++;
          } else {
            categorySentiment.neutral++;
          }
        }
      );
    });

    return sentimentByCategory;
  }

  generateSearchableInsights(reviewClassifications) {
    const insights = {
      most_searched_topics: [],
      trending_keywords: [],
      category_insights: {},
    };

    // This would be enhanced with actual search analytics in production
    return insights;
  }

  analyzeLanguages(reviewClassifications) {
    const languageStats = {};

    reviewClassifications.forEach((classification) => {
      const lang = classification.language_detected;
      languageStats[lang] = (languageStats[lang] || 0) + 1;
    });

    return languageStats;
  }

  // Helper methods for category-specific sentiment analysis
  getCategoryPositiveWords(category) {
    const positiveWords = {
      "Product Quality": [
        "excellent quality",
        "high quality",
        "premium",
        "durable",
        "well made",
        "solid",
      ],
      "Design & Appearance": [
        "beautiful",
        "attractive",
        "stylish",
        "elegant",
        "gorgeous",
        "stunning",
      ],
      "Value for Money": [
        "great value",
        "worth it",
        "affordable",
        "budget friendly",
        "good deal",
      ],
      "Delivery & Shipping": [
        "fast delivery",
        "quick shipping",
        "well packaged",
        "arrived early",
      ],
      "Customer Service": [
        "helpful",
        "responsive",
        "friendly",
        "professional",
        "supportive",
      ],
      "Sizing & Fit": [
        "perfect fit",
        "true to size",
        "comfortable",
        "well fitted",
      ],
      Functionality: [
        "works great",
        "efficient",
        "effective",
        "reliable",
        "functional",
      ],
      "User Experience": [
        "satisfied",
        "happy",
        "pleased",
        "exceeded expectations",
        "love it",
      ],
    };

    return positiveWords[category] || [];
  }

  getCategoryNegativeWords(category) {
    const negativeWords = {
      "Product Quality": [
        "poor quality",
        "cheap",
        "flimsy",
        "breaks",
        "defective",
        "low quality",
      ],
      "Design & Appearance": [
        "ugly",
        "unattractive",
        "poor design",
        "cheap looking",
        "disappointing",
      ],
      "Value for Money": [
        "overpriced",
        "not worth it",
        "expensive",
        "waste of money",
        "bad value",
      ],
      "Delivery & Shipping": [
        "slow delivery",
        "late",
        "damaged",
        "poor packaging",
        "delayed",
      ],
      "Customer Service": [
        "unhelpful",
        "slow response",
        "rude",
        "unprofessional",
        "poor support",
      ],
      "Sizing & Fit": [
        "wrong size",
        "too small",
        "too big",
        "poor fit",
        "uncomfortable",
      ],
      Functionality: [
        "doesn't work",
        "broken",
        "defective",
        "useless",
        "ineffective",
      ],
      "User Experience": [
        "disappointed",
        "frustrated",
        "hate it",
        "waste of time",
        "regret",
      ],
    };

    return negativeWords[category] || [];
  }

  calculateConfidenceScore(keywords, sentiment) {
    const keywordCount = keywords.length;
    const sentimentConfidence = sentiment.confidence;

    // Higher confidence for more keyword matches and stronger sentiment
    return Math.min(0.95, keywordCount * 0.1 + sentimentConfidence * 0.8);
  }
}

module.exports = new AdvancedReviewClassifier();
