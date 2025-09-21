const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ReviewTheme = sequelize.define('ReviewTheme', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    product_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'products',
        key: 'id'
      }
    },
    theme_name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: 'Name of the theme (e.g., "Product Quality", "Delivery Experience")'
    },
    theme_category: {
      type: DataTypes.ENUM(
        'product_quality', 'delivery', 'customer_service', 'packaging', 
        'value_for_money', 'design', 'functionality', 'durability',
        'user_experience', 'brand_reputation', 'comparison', 'other'
      ),
      allowNull: false,
    },
    frequency: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 0
      },
      comment: 'Number of reviews mentioning this theme'
    },
    frequency_percent: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,
      validate: {
        min: 0,
        max: 100
      },
      comment: 'Percentage of reviews mentioning this theme'
    },
    
    // Sentiment Analysis for Theme
    positive_mentions: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: 0
      }
    },
    neutral_mentions: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: 0
      }
    },
    negative_mentions: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: 0
      }
    },
    sentiment_score: {
      type: DataTypes.DECIMAL(4, 3),
      allowNull: true,
      validate: {
        min: -1,
        max: 1
      },
      comment: 'Average sentiment score for this theme (-1 to 1)'
    },
    
    // Business Intelligence
    business_impact: {
      type: DataTypes.ENUM('critical', 'high', 'medium', 'low'),
      allowNull: false,
      defaultValue: 'medium',
    },
    impact_score: {
      type: DataTypes.DECIMAL(4, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 10
      },
      comment: 'Business impact score (0-10)'
    },
    conversion_impact: {
      type: DataTypes.ENUM('positive', 'neutral', 'negative'),
      allowNull: true,
      comment: 'Impact on conversion rate'
    },
    
    // Theme Details
    key_phrases: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Key phrases associated with this theme'
    },
    semantic_cluster: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Related words and concepts in semantic cluster'
    },
    sub_themes: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Sub-themes or specific aspects of this theme'
    },
    
    // Evidence and Examples
    positive_examples: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Example positive mentions of this theme'
    },
    negative_examples: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Example negative mentions of this theme'
    },
    improvement_signals: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Signals for improvement in this theme area'
    },
    
    // Trending and Evolution
    trend_direction: {
      type: DataTypes.ENUM('increasing', 'stable', 'decreasing'),
      defaultValue: 'stable',
    },
    trend_strength: {
      type: DataTypes.DECIMAL(4, 3),
      allowNull: true,
      validate: {
        min: 0,
        max: 1
      },
      comment: 'Strength of the trend (0-1)'
    },
    emergence_date: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'When this theme first emerged'
    },
    peak_date: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'When this theme peaked in mentions'
    },
    
    // Quality and Reliability
    confidence_score: {
      type: DataTypes.DECIMAL(4, 3),
      allowNull: false,
      validate: {
        min: 0,
        max: 1
      },
      comment: 'Confidence in theme extraction accuracy'
    },
    data_quality: {
      type: DataTypes.ENUM('high', 'medium', 'low'),
      defaultValue: 'medium',
      comment: 'Quality of data supporting this theme'
    },
    
    // Cross-Theme Relationships
    related_themes: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'IDs of related themes and correlation strength'
    },
    competing_themes: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Themes that compete or contradict with this one'
    },
    
    // Analysis Metadata
    last_updated: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    analysis_version: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Version of analysis that generated this theme'
    },
    extraction_method: {
      type: DataTypes.ENUM('ai_semantic', 'ai_keyword', 'manual', 'hybrid'),
      defaultValue: 'ai_semantic',
    },
    
    // Visibility and Status
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    is_featured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether to highlight this theme in UI'
    },
    display_order: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Order for displaying themes in UI'
    },
    
    // Metadata
    metadata: {
      type: DataTypes.JSON,
      defaultValue: {},
      comment: 'Additional metadata for theme analysis'
    }
  }, {
    tableName: 'review_themes',
    indexes: [
      {
        fields: ['product_id']
      },
      {
        fields: ['theme_category']
      },
      {
        fields: ['business_impact']
      },
      {
        fields: ['frequency']
      },
      {
        fields: ['sentiment_score']
      },
      {
        fields: ['trend_direction']
      },
      {
        fields: ['is_active']
      },
      {
        fields: ['is_featured']
      },
      {
        fields: ['display_order']
      },
      {
        unique: true,
        fields: ['product_id', 'theme_name']
      }
    ],
    hooks: {
      beforeValidate: (theme) => {
        // Calculate sentiment percentages
        const total = theme.positive_mentions + theme.neutral_mentions + theme.negative_mentions;
        if (total > 0) {
          theme.frequency = total;
        }
        
        // Calculate sentiment score
        if (total > 0) {
          const positiveRatio = theme.positive_mentions / total;
          const negativeRatio = theme.negative_mentions / total;
          theme.sentiment_score = positiveRatio - negativeRatio; // Range: -1 to 1
        }
      }
    }
  });

  // Instance methods
  ReviewTheme.prototype.getSentimentDistribution = function() {
    const total = this.positive_mentions + this.neutral_mentions + this.negative_mentions;
    if (total === 0) return { positive: 0, neutral: 0, negative: 0 };
    
    return {
      positive: Math.round((this.positive_mentions / total) * 100),
      neutral: Math.round((this.neutral_mentions / total) * 100),
      negative: Math.round((this.negative_mentions / total) * 100)
    };
  };

  ReviewTheme.prototype.getOverallSentiment = function() {
    if (this.sentiment_score > 0.3) return 'positive';
    if (this.sentiment_score < -0.3) return 'negative';
    return 'neutral';
  };

  ReviewTheme.prototype.isSignificant = function(minFrequency = 5, minPercent = 5) {
    return this.frequency >= minFrequency && this.frequency_percent >= minPercent;
  };

  ReviewTheme.prototype.isTrending = function() {
    return this.trend_direction === 'increasing' && 
           this.trend_strength && 
           this.trend_strength > 0.5;
  };

  ReviewTheme.prototype.needsAttention = function() {
    return this.business_impact === 'critical' && 
           this.getOverallSentiment() === 'negative';
  };

  // Static methods
  ReviewTheme.getTopThemesForProduct = async function(productId, limit = 10) {
    return await ReviewTheme.findAll({
      where: {
        product_id: productId,
        is_active: true
      },
      order: [
        ['frequency', 'DESC'],
        ['impact_score', 'DESC'],
        ['confidence_score', 'DESC']
      ],
      limit
    });
  };

  ReviewTheme.getCriticalThemesForProduct = async function(productId) {
    return await ReviewTheme.findAll({
      where: {
        product_id: productId,
        business_impact: ['critical', 'high'],
        is_active: true
      },
      order: [
        ['impact_score', 'DESC'],
        ['frequency', 'DESC']
      ]
    });
  };

  ReviewTheme.getTrendingThemes = async function(limit = 20) {
    return await ReviewTheme.findAll({
      where: {
        trend_direction: 'increasing',
        is_active: true,
        trend_strength: { [sequelize.Sequelize.Op.gte]: 0.5 }
      },
      order: [
        ['trend_strength', 'DESC'],
        ['frequency', 'DESC']
      ],
      limit
    });
  };

  ReviewTheme.getThemesByCategory = async function(productId, category) {
    return await ReviewTheme.findAll({
      where: {
        product_id: productId,
        theme_category: category,
        is_active: true
      },
      order: [
        ['frequency', 'DESC'],
        ['sentiment_score', 'DESC']
      ]
    });
  };

  return ReviewTheme;
};

