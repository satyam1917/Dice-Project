const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Product = sequelize.define(
    "Product",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [1, 500],
        },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      category: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          notEmpty: true,
          isIn: [
            [
              "electronics",
              "fashion",
              "home",
              "beauty",
              "sports",
              "books",
              "toys",
              "automotive",
              "other",
            ],
          ],
        },
      },
      subcategory: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      brand: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        validate: {
          min: 0,
        },
      },
      currency: {
        type: DataTypes.STRING(3),
        defaultValue: "INR",
        validate: {
          isIn: [["INR", "USD", "EUR", "GBP"]],
        },
      },
      price_range: {
        type: DataTypes.ENUM("budget", "mid-range", "premium", "luxury"),
        allowNull: true,
      },
      image_urls: {
        type: DataTypes.JSON,
        defaultValue: [],
      },
      specifications: {
        type: DataTypes.JSON,
        defaultValue: {},
      },
      availability: {
        type: DataTypes.ENUM(
          "in_stock",
          "out_of_stock",
          "limited_stock",
          "discontinued"
        ),
        defaultValue: "in_stock",
      },
      average_rating: {
        type: DataTypes.DECIMAL(3, 2),
        allowNull: true,
        validate: {
          min: 0,
          max: 5,
        },
      },
      total_reviews: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        validate: {
          min: 0,
        },
      },
      seller_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      seller_name: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      tags: {
        type: DataTypes.JSON,
        defaultValue: [],
      },
      metadata: {
        type: DataTypes.JSON,
        defaultValue: {},
        comment: "Additional product metadata for AI analysis",
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      ai_analysis_enabled: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        comment: "Whether AI review analysis is enabled for this product",
      },
      last_ai_analysis: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: "Timestamp of last AI analysis run",
      },
      ai_analysis_version: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: "Version of AI model used for last analysis",
      },
    },
    {
      tableName: "products",
      indexes: [
        {
          fields: ["category"],
        },
        {
          fields: ["brand"],
        },
        {
          fields: ["price_range"],
        },
        {
          fields: ["average_rating"],
        },
        {
          fields: ["is_active"],
        },
        {
          fields: ["ai_analysis_enabled"],
        },
      ],
      hooks: {
        beforeValidate: (product) => {
          // Auto-determine price range based on price
          if (product.price && !product.price_range) {
            if (product.price < 500) product.price_range = "budget";
            else if (product.price < 2000) product.price_range = "mid-range";
            else if (product.price < 10000) product.price_range = "premium";
            else product.price_range = "luxury";
          }
        },
      },
    }
  );

  // Instance methods
  Product.prototype.getReviews = async function () {
    const { Review } = require("./index");
    return await Review.findAll({
      where: {
        product_id: this.id,
        moderation_status: "approved",
      },
    });
  };

  Product.prototype.updateReviewStats = async function (rating) {
    const reviews = await this.getReviews();
    const totalReviews = reviews.length;
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);

    this.total_reviews = totalReviews;
    this.average_rating =
      totalReviews > 0 ? (totalRating / totalReviews).toFixed(2) : null;

    await this.save();
  };

  Product.prototype.needsAIAnalysis = function () {
    if (!this.ai_analysis_enabled) return false;
    if (this.total_reviews < 5) return false; // Minimum reviews for analysis

    // Check if analysis is outdated (more than 7 days old)
    if (!this.last_ai_analysis) return true;

    const daysSinceAnalysis =
      (Date.now() - new Date(this.last_ai_analysis).getTime()) /
      (1000 * 60 * 60 * 24);
    return daysSinceAnalysis > 7;
  };

  return Product;
};
