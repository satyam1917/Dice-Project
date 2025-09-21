const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ReviewSummary = sequelize.define('ReviewSummary', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    product_id: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true, // One summary per product
      references: {
        model: 'products',
        key: 'id'
      }
    },
    // Executive Summary
    customer_facing_summary: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: 'Compelling summary for potential buyers (80 words max)'
    },
    business_facing_summary: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Detailed summary for internal business teams'
    },
    key_differentiators: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Key points that differentiate this product'
    },
    purchase_recommendation: {
      type: DataTypes.ENUM('strongly_recommend', 'recommend', 'neutral', 'caution'),
      allowNull: true,
    },
    confidence_score: {
      type: DataTypes.DECIMAL(4, 3),
      allowNull: false,
      validate: {
        min: 0,
        max: 1
      },
      comment: 'Overall confidence in the analysis (0-1)'
    },
    
    // Sentiment Analysis
    overall_sentiment: {
      type: DataTypes.ENUM('positive', 'neutral', 'negative'),
      allowNull: false,
    },
    sentiment_confidence: {
      type: DataTypes.DECIMAL(4, 3),
      allowNull: false,
      validate: {
        min: 0,
        max: 1
      }
    },
    positive_percent: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,
      validate: {
        min: 0,
        max: 100
      }
    },
    neutral_percent: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,
      validate: {
        min: 0,
        max: 100
      }
    },
    negative_percent: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,
      validate: {
        min: 0,
        max: 100
      }
    },
    emotional_intensity: {
      type: DataTypes.DECIMAL(4, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 10
      },
      comment: 'Emotional intensity score (0-10)'
    },
    emotional_profile: {
      type: DataTypes.JSON,
      defaultValue: {},
      comment: 'Detailed emotional analysis from multi-agent system'
    },
    
    // Theme Analysis
    primary_themes: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Main themes extracted from reviews with sentiment and frequency'
    },
    theme_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: 'Total number of themes identified'
    },
    critical_themes: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Themes with high business impact'
    },
    emerging_themes: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'New or trending themes'
    },
    
    // Quality Assessment
    overall_quality_score: {
      type: DataTypes.DECIMAL(4, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 10
      }
    },
    build_quality_score: {
      type: DataTypes.DECIMAL(4, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 10
      }
    },
    material_quality_score: {
      type: DataTypes.DECIMAL(4, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 10
      }
    },
    durability_score: {
      type: DataTypes.DECIMAL(4, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 10
      }
    },
    value_perception: {
      type: DataTypes.ENUM('excellent', 'good', 'fair', 'poor'),
      allowNull: true,
    },
    quality_trend: {
      type: DataTypes.ENUM('improving', 'stable', 'declining'),
      allowNull: true,
    },
    
    // Business Intelligence
    strategic_insights: {
      type: DataTypes.JSON,
      defaultValue: {},
      comment: 'Strategic business insights from multi-agent analysis'
    },
    competitive_intelligence: {
      type: DataTypes.JSON,
      defaultValue: {},
      comment: 'Competitive analysis and market positioning'
    },
    customer_segments: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Identified customer segments and their preferences'
    },
    growth_opportunities: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Business growth and improvement opportunities'
    },
    
    // Action Items
    action_items: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Prioritized action items with timelines and impact'
    },
    critical_actions: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'High-priority action items requiring immediate attention'
    },
    improvement_areas: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Areas identified for product improvement'
    },
    
    // Analytics and Metadata
    reviews_analyzed_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 0
      }
    },
    analysis_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    ai_model_version: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Version of AI model used for analysis'
    },
    workflow_version: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Version of multi-agent workflow'
    },
    processing_time_ms: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Time taken for analysis in milliseconds'
    },
    agent_success_rate: {
      type: DataTypes.DECIMAL(4, 3),
      allowNull: true,
      validate: {
        min: 0,
        max: 1
      },
      comment: 'Success rate of multi-agent workflow (0-1)'
    },
    
    // Engagement Metrics
    view_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: 'Number of times summary was viewed'
    },
    helpful_votes: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: 'Votes indicating summary helpfulness'
    },
    conversion_impact: {
      type: DataTypes.DECIMAL(4, 3),
      allowNull: true,
      comment: 'Measured impact on conversion rate'
    },
    
    // Status and Validity
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    needs_refresh: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether summary needs to be regenerated'
    },
    refresh_reason: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Reason why refresh is needed'
    },
    expiry_date: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Date when summary should be refreshed'
    },
    
    // Additional Analytics
    metadata: {
      type: DataTypes.JSON,
      defaultValue: {},
      comment: 'Additional metadata for analysis and debugging'
    }
  }, {
    tableName: 'review_summaries',
    indexes: [
      {
        fields: ['product_id'],
        unique: true
      },
      {
        fields: ['overall_sentiment']
      },
      {
        fields: ['confidence_score']
      },
      {
        fields: ['overall_quality_score']
      },
      {
        fields: ['analysis_date']
      },
      {
        fields: ['is_active']
      },
      {
        fields: ['needs_refresh']
      },
      {
        fields: ['purchase_recommendation']
      }
    ],
    hooks: {
      beforeValidate: (summary) => {
        // Ensure sentiment percentages add up to 100%
        const total = parseFloat(summary.positive_percent) + 
                     parseFloat(summary.neutral_percent) + 
                     parseFloat(summary.negative_percent);
        
        if (Math.abs(total - 100) > 0.1) {
          // Normalize percentages
          const factor = 100 / total;
          summary.positive_percent = (summary.positive_percent * factor).toFixed(2);
          summary.neutral_percent = (summary.neutral_percent * factor).toFixed(2);
          summary.negative_percent = (summary.negative_percent * factor).toFixed(2);
        }
      },
      afterCreate: (summary) => {
        // Set expiry date (7 days from now)
        summary.expiry_date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        summary.save();
      }
    }
  });

  // Instance methods
  ReviewSummary.prototype.incrementViewCount = async function() {
    this.view_count += 1;
    await this.save();
  };

  ReviewSummary.prototype.isExpired = function() {
    if (!this.expiry_date) return false;
    return new Date() > new Date(this.expiry_date);
  };

  ReviewSummary.prototype.shouldRefresh = function() {
    return this.needs_refresh || this.isExpired() || !this.is_active;
  };

  ReviewSummary.prototype.getTopThemes = function(limit = 5) {
    if (!this.primary_themes || !Array.isArray(this.primary_themes)) return [];
    
    return this.primary_themes
      .sort((a, b) => (b.frequency || 0) - (a.frequency || 0))
      .slice(0, limit);
  };

  ReviewSummary.prototype.getCriticalActionItems = function() {
    if (!this.action_items || !Array.isArray(this.action_items)) return [];
    
    return this.action_items.filter(item => 
      item.priority === 'critical' || item.priority === 'high'
    );
  };

  ReviewSummary.prototype.getSentimentSummary = function() {
    return {
      overall: this.overall_sentiment,
      confidence: this.sentiment_confidence,
      distribution: {
        positive: this.positive_percent,
        neutral: this.neutral_percent,
        negative: this.negative_percent
      },
      emotional_intensity: this.emotional_intensity
    };
  };

  // Static methods
  ReviewSummary.findExpiredSummaries = async function() {
    const now = new Date();
    return await ReviewSummary.findAll({
      where: {
        [sequelize.Sequelize.Op.or]: [
          { expiry_date: { [sequelize.Sequelize.Op.lt]: now } },
          { needs_refresh: true }
        ],
        is_active: true
      }
    });
  };

  ReviewSummary.getHighQualitySummaries = async function(limit = 10) {
    return await ReviewSummary.findAll({
      where: {
        is_active: true,
        confidence_score: { [sequelize.Sequelize.Op.gte]: 0.8 }
      },
      order: [
        ['confidence_score', 'DESC'],
        ['overall_quality_score', 'DESC'],
        ['view_count', 'DESC']
      ],
      limit
    });
  };

  return ReviewSummary;
};

