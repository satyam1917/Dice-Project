const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Review = sequelize.define(
    "Review",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      product_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "products",
          key: "id",
        },
      },
      user_id: {
        type: DataTypes.UUID,
        allowNull: true, // Anonymous reviews allowed
      },
      user_name: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
          len: [1, 100],
        },
      },
      rating: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          min: 1,
          max: 5,
        },
      },
      title: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
          len: [1, 200],
        },
      },
      text: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [3, 5000], // Minimum 3 chars for meaningful analysis
        },
      },
      language: {
        type: DataTypes.STRING(10),
        defaultValue: "en",
        validate: {
          isIn: [["en", "hi", "bn", "ta", "te", "ml", "kn", "gu", "mr", "pa"]], // Indian languages
        },
      },
      verified_purchase: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      helpful_votes: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        validate: {
          min: 0,
        },
      },
      total_votes: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        validate: {
          min: 0,
        },
      },
      images: {
        type: DataTypes.JSON,
        defaultValue: [],
        comment: "URLs of review images uploaded by user",
      },
      review_date: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      purchase_date: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      // AI Analysis Fields
      ai_sentiment: {
        type: DataTypes.ENUM("positive", "neutral", "negative"),
        allowNull: true,
        comment: "AI-detected sentiment",
      },
      ai_sentiment_confidence: {
        type: DataTypes.DECIMAL(4, 3),
        allowNull: true,
        validate: {
          min: 0,
          max: 1,
        },
        comment: "Confidence score for AI sentiment (0-1)",
      },
      ai_themes: {
        type: DataTypes.JSON,
        defaultValue: [],
        comment: "AI-extracted themes from review text",
      },
      ai_emotion_scores: {
        type: DataTypes.JSON,
        defaultValue: {},
        comment: "Emotional analysis scores (joy, anger, satisfaction, etc.)",
      },
      ai_quality_indicators: {
        type: DataTypes.JSON,
        defaultValue: {},
        comment: "Product quality signals detected by AI",
      },
      ai_processed: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        comment: "Whether this review has been processed by AI",
      },
      ai_processing_date: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      // Moderation and Quality Fields
      is_spam: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      is_inappropriate: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      moderation_status: {
        type: DataTypes.ENUM("pending", "approved", "rejected", "flagged"),
        defaultValue: "pending",
      },
      quality_score: {
        type: DataTypes.DECIMAL(4, 3),
        allowNull: true,
        validate: {
          min: 0,
          max: 1,
        },
        comment: "Review quality score (0-1) based on length, detail, etc.",
      },
      // Metadata
      source: {
        type: DataTypes.ENUM("mobile_app", "website", "api", "import"),
        defaultValue: "mobile_app",
      },
      device_info: {
        type: DataTypes.JSON,
        defaultValue: {},
      },
      location_data: {
        type: DataTypes.JSON,
        defaultValue: {},
      },
      metadata: {
        type: DataTypes.JSON,
        defaultValue: {},
      },
    },
    {
      tableName: "reviews",
      indexes: [
        {
          fields: ["product_id"],
        },
        {
          fields: ["user_id"],
        },
        {
          fields: ["rating"],
        },
        {
          fields: ["review_date"],
        },
        {
          fields: ["ai_sentiment"],
        },
        {
          fields: ["ai_processed"],
        },
        {
          fields: ["moderation_status"],
        },
        {
          fields: ["verified_purchase"],
        },
        {
          fields: ["quality_score"],
        },
      ],
      hooks: {
        beforeCreate: (review) => {
          // Calculate quality score based on review characteristics
          review.quality_score = calculateReviewQuality(review);
        },
        beforeUpdate: (review) => {
          // Recalculate quality score if text changed
          if (review.changed("text")) {
            review.quality_score = calculateReviewQuality(review);
          }
        },
      },
    }
  );

  // Instance methods
  Review.prototype.getHelpfulnessRatio = function () {
    if (this.total_votes === 0) return 0;
    return this.helpful_votes / this.total_votes;
  };

  Review.prototype.getDaysSincePurchase = function () {
    if (!this.purchase_date) return null;
    return Math.floor(
      (new Date() - new Date(this.purchase_date)) / (1000 * 60 * 60 * 24)
    );
  };

  Review.prototype.isHighQuality = function () {
    return this.quality_score && this.quality_score > 0.7;
  };

  Review.prototype.needsAIProcessing = function () {
    return (
      !this.ai_processed &&
      this.moderation_status === "approved" &&
      !this.is_spam &&
      !this.is_inappropriate
    );
  };

  // Static methods
  Review.getReviewsForAIAnalysis = async function (productId, limit = 100) {
    return await Review.findAll({
      where: {
        product_id: productId,
        moderation_status: "approved",
        is_spam: false,
        is_inappropriate: false,
      },
      order: [
        ["helpful_votes", "DESC"],
        ["quality_score", "DESC"],
        ["review_date", "DESC"],
      ],
      limit,
    });
  };

  return Review;
};

// Helper function to calculate review quality score
function calculateReviewQuality(review) {
  let score = 0.5; // Base score

  // Length factor (optimal 100-500 characters)
  const textLength = review.text ? review.text.length : 0;
  if (textLength >= 100 && textLength <= 500) {
    score += 0.2;
  } else if (textLength >= 50) {
    score += 0.1;
  }

  // Title presence
  if (review.title && review.title.trim().length > 0) {
    score += 0.1;
  }

  // Verified purchase bonus
  if (review.verified_purchase) {
    score += 0.1;
  }

  // Images bonus
  if (review.images && review.images.length > 0) {
    score += 0.1;
  }

  // Ensure score is between 0 and 1
  return Math.min(Math.max(score, 0), 1);
}
