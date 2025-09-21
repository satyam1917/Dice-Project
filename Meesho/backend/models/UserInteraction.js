const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const UserInteraction = sequelize.define('UserInteraction', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: true, // Anonymous interactions allowed
      comment: 'User ID if logged in, null for anonymous users'
    },
    session_id: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Session identifier for tracking anonymous users'
    },
    product_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'products',
        key: 'id'
      }
    },
    review_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'reviews',
        key: 'id'
      },
      comment: 'Specific review if interaction is review-related'
    },
    
    // Interaction Types
    interaction_type: {
      type: DataTypes.ENUM(
        'view_summary', 'click_theme', 'expand_details', 'view_reviews',
        'helpful_vote', 'unhelpful_vote', 'share_summary', 'copy_link',
        'click_action_item', 'filter_by_theme', 'sort_reviews',
        'add_to_cart', 'save_product', 'compare_product', 'exit_page'
      ),
      allowNull: false,
    },
    interaction_category: {
      type: DataTypes.ENUM('engagement', 'conversion', 'feedback', 'navigation'),
      allowNull: false,
    },
    
    // Interaction Details
    interaction_data: {
      type: DataTypes.JSON,
      defaultValue: {},
      comment: 'Additional data about the interaction (theme clicked, filter applied, etc.)'
    },
    source_component: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'UI component that triggered the interaction'
    },
    target_element: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Specific element that was interacted with'
    },
    
    // Context Information
    page_context: {
      type: DataTypes.ENUM('product_detail', 'search_results', 'category_page', 'recommendation', 'home'),
      allowNull: true,
    },
    device_type: {
      type: DataTypes.ENUM('mobile', 'tablet', 'desktop', 'unknown'),
      defaultValue: 'unknown',
    },
    app_version: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    platform: {
      type: DataTypes.ENUM('android', 'ios', 'web', 'other'),
      allowNull: true,
    },
    
    // Timing and Sequence
    interaction_timestamp: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    session_start: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'When the user session started'
    },
    time_on_page: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Time spent on page in seconds'
    },
    sequence_number: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Order of interaction within session'
    },
    
    // Engagement Metrics
    engagement_depth: {
      type: DataTypes.ENUM('shallow', 'medium', 'deep'),
      defaultValue: 'shallow',
      comment: 'Level of user engagement with content'
    },
    content_consumed_percent: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 100
      },
      comment: 'Percentage of content consumed (scrolling, reading time)'
    },
    interaction_quality: {
      type: DataTypes.ENUM('high', 'medium', 'low'),
      defaultValue: 'medium',
      comment: 'Quality of interaction based on duration and depth'
    },
    
    // Attribution and Conversion
    led_to_conversion: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether this interaction contributed to a conversion'
    },
    conversion_type: {
      type: DataTypes.ENUM('purchase', 'add_to_cart', 'save_for_later', 'share', 'other'),
      allowNull: true,
    },
    conversion_value: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: 'Monetary value of conversion if applicable'
    },
    attribution_weight: {
      type: DataTypes.DECIMAL(4, 3),
      allowNull: true,
      validate: {
        min: 0,
        max: 1
      },
      comment: 'Weight of this interaction in conversion attribution'
    },
    
    // AI Summary Specific Interactions
    summary_version: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Version of AI summary when interaction occurred'
    },
    theme_clicked: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Specific theme that was clicked'
    },
    action_item_clicked: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Action item that was clicked'
    },
    sentiment_filter: {
      type: DataTypes.ENUM('positive', 'neutral', 'negative', 'all'),
      allowNull: true,
      comment: 'Sentiment filter applied during interaction'
    },
    
    // Location and Demographics
    location_data: {
      type: DataTypes.JSON,
      defaultValue: {},
      comment: 'Geographic location data (city, state, country)'
    },
    user_segment: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'User segment if available from ML models'
    },
    customer_type: {
      type: DataTypes.ENUM('new', 'returning', 'loyal', 'at_risk', 'unknown'),
      defaultValue: 'unknown',
    },
    
    // Experiment and Personalization
    experiment_id: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'A/B test or experiment ID if applicable'
    },
    experiment_variant: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Experiment variant shown to user'
    },
    personalization_applied: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether personalization was applied'
    },
    personalization_type: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Type of personalization applied'
    },
    
    // Technical Metadata
    user_agent: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    ip_address: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    referrer: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    utm_params: {
      type: DataTypes.JSON,
      defaultValue: {},
      comment: 'UTM parameters for attribution'
    },
    
    // Analysis Flags
    is_bot: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether interaction was from a bot'
    },
    is_anomaly: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether interaction was flagged as anomalous'
    },
    quality_score: {
      type: DataTypes.DECIMAL(4, 3),
      allowNull: true,
      validate: {
        min: 0,
        max: 1
      },
      comment: 'Quality score of the interaction'
    },
    
    // Additional Metadata
    metadata: {
      type: DataTypes.JSON,
      defaultValue: {},
      comment: 'Additional flexible metadata'
    }
  }, {
    tableName: 'user_interactions',
    indexes: [
      {
        fields: ['user_id']
      },
      {
        fields: ['session_id']
      },
      {
        fields: ['product_id']
      },
      {
        fields: ['review_id']
      },
      {
        fields: ['interaction_type']
      },
      {
        fields: ['interaction_category']
      },
      {
        fields: ['interaction_timestamp']
      },
      {
        fields: ['led_to_conversion']
      },
      {
        fields: ['device_type']
      },
      {
        fields: ['platform']
      },
      {
        fields: ['page_context']
      },
      {
        fields: ['customer_type']
      },
      {
        fields: ['is_bot']
      },
      {
        fields: ['quality_score']
      }
    ],
    hooks: {
      beforeCreate: (interaction) => {
        // Calculate engagement depth based on interaction type and data
        interaction.engagement_depth = calculateEngagementDepth(interaction);
        
        // Set interaction quality based on various factors
        interaction.quality_score = calculateInteractionQuality(interaction);
      }
    }
  });

  // Instance methods
  UserInteraction.prototype.getEngagementScore = function() {
    let score = 0.5; // Base score
    
    // Time on page bonus
    if (this.time_on_page) {
      if (this.time_on_page > 120) score += 0.3; // 2+ minutes
      else if (this.time_on_page > 60) score += 0.2; // 1+ minutes
      else if (this.time_on_page > 30) score += 0.1; // 30+ seconds
    }
    
    // Content consumed bonus
    if (this.content_consumed_percent) {
      score += (this.content_consumed_percent / 100) * 0.2;
    }
    
    // Conversion bonus
    if (this.led_to_conversion) {
      score += 0.3;
    }
    
    return Math.min(score, 1);
  };

  UserInteraction.prototype.isHighValue = function() {
    return this.led_to_conversion || 
           this.engagement_depth === 'deep' ||
           this.quality_score > 0.8;
  };

  UserInteraction.prototype.getDurationMinutes = function() {
    if (!this.time_on_page) return 0;
    return Math.round(this.time_on_page / 60 * 100) / 100;
  };

  // Static methods
  UserInteraction.getEngagementMetrics = async function(productId, timeframe = '7days') {
    const whereClause = { product_id: productId };
    
    if (timeframe === '7days') {
      whereClause.interaction_timestamp = {
        [sequelize.Sequelize.Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      };
    }
    
    const interactions = await UserInteraction.findAll({ where: whereClause });
    
    return {
      total_interactions: interactions.length,
      unique_users: new Set(interactions.map(i => i.user_id || i.session_id)).size,
      conversion_rate: interactions.filter(i => i.led_to_conversion).length / interactions.length,
      avg_time_on_page: interactions.reduce((sum, i) => sum + (i.time_on_page || 0), 0) / interactions.length,
      top_interactions: getTopInteractionTypes(interactions)
    };
  };

  UserInteraction.getConversionFunnel = async function(productId) {
    const interactions = await UserInteraction.findAll({
      where: { product_id: productId },
      order: [['interaction_timestamp', 'ASC']]
    });

    const funnel = {
      view_summary: 0,
      click_theme: 0,
      view_reviews: 0,
      add_to_cart: 0,
      purchase: 0
    };

    interactions.forEach(interaction => {
      if (funnel.hasOwnProperty(interaction.interaction_type)) {
        funnel[interaction.interaction_type]++;
      }
    });

    return funnel;
  };

  UserInteraction.getUserJourney = async function(userIdOrSession) {
    const whereClause = {
      [sequelize.Sequelize.Op.or]: [
        { user_id: userIdOrSession },
        { session_id: userIdOrSession }
      ]
    };

    return await UserInteraction.findAll({
      where: whereClause,
      order: [['interaction_timestamp', 'ASC']],
      include: [
        { model: sequelize.models.Product, as: 'product' },
        { model: sequelize.models.Review, as: 'review', required: false }
      ]
    });
  };

  return UserInteraction;
};

// Helper functions
function calculateEngagementDepth(interaction) {
  let depth = 'shallow';
  
  // Deep engagement indicators
  if (interaction.interaction_type === 'view_reviews' ||
      interaction.interaction_type === 'click_action_item' ||
      interaction.led_to_conversion) {
    depth = 'deep';
  }
  // Medium engagement indicators  
  else if (interaction.interaction_type === 'click_theme' ||
           interaction.interaction_type === 'expand_details' ||
           (interaction.time_on_page && interaction.time_on_page > 60)) {
    depth = 'medium';
  }
  
  return depth;
}

function calculateInteractionQuality(interaction) {
  let score = 0.5; // Base score
  
  // High-quality interaction types
  if (['add_to_cart', 'save_product', 'view_reviews'].includes(interaction.interaction_type)) {
    score += 0.3;
  }
  
  // Time on page bonus
  if (interaction.time_on_page > 60) score += 0.2;
  
  // Content consumption bonus
  if (interaction.content_consumed_percent > 50) score += 0.1;
  
  // Conversion bonus
  if (interaction.led_to_conversion) score += 0.2;
  
  // Bot penalty
  if (interaction.is_bot) score -= 0.3;
  
  return Math.min(Math.max(score, 0), 1);
}

function getTopInteractionTypes(interactions) {
  const counts = {};
  interactions.forEach(i => {
    counts[i.interaction_type] = (counts[i.interaction_type] || 0) + 1;
  });
  
  return Object.entries(counts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([type, count]) => ({ type, count }));
}

