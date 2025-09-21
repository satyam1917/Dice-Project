const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const AnalyticsEvent = sequelize.define('AnalyticsEvent', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    event_type: {
      type: DataTypes.ENUM(
        'ai_analysis_started', 'ai_analysis_completed', 'ai_analysis_failed',
        'summary_generated', 'summary_viewed', 'summary_refreshed',
        'model_inference', 'workflow_executed', 'agent_completed',
        'performance_metric', 'error_occurred', 'user_feedback',
        'system_health', 'data_quality', 'business_metric'
      ),
      allowNull: false,
    },
    event_category: {
      type: DataTypes.ENUM('ai_system', 'user_behavior', 'performance', 'business', 'system'),
      allowNull: false,
    },
    event_name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Descriptive name of the event'
    },
    event_description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Detailed description of what happened'
    },
    
    // Entity References
    product_id: {
      type: DataTypes.UUID,
      allowNull: true,
      comment: 'Product associated with this event'
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: true,
      comment: 'User associated with this event'
    },
    session_id: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Session associated with this event'
    },
    
    // Event Data
    event_data: {
      type: DataTypes.JSON,
      defaultValue: {},
      comment: 'Structured data related to the event'
    },
    event_value: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: true,
      comment: 'Numeric value associated with event (time, count, amount, etc.)'
    },
    event_unit: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Unit of measurement for event_value'
    },
    
    // Performance Metrics
    processing_time_ms: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Time taken to process in milliseconds'
    },
    memory_usage_mb: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: 'Memory usage in megabytes'
    },
    cpu_usage_percent: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      comment: 'CPU usage percentage'
    },
    tokens_consumed: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'AI tokens consumed for this event'
    },
    cost_estimate: {
      type: DataTypes.DECIMAL(10, 4),
      allowNull: true,
      comment: 'Estimated cost in currency units'
    },
    
    // AI System Metrics
    model_version: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'AI model version used'
    },
    workflow_version: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Workflow version executed'
    },
    confidence_score: {
      type: DataTypes.DECIMAL(4, 3),
      allowNull: true,
      validate: {
        min: 0,
        max: 1
      },
      comment: 'Confidence score from AI analysis'
    },
    quality_score: {
      type: DataTypes.DECIMAL(4, 3),
      allowNull: true,
      validate: {
        min: 0,
        max: 1
      },
      comment: 'Quality score of output/result'
    },
    
    // Error Information
    error_code: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Error code if event represents an error'
    },
    error_message: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Error message details'
    },
    error_stack: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Error stack trace for debugging'
    },
    severity: {
      type: DataTypes.ENUM('critical', 'high', 'medium', 'low', 'info'),
      defaultValue: 'info',
    },
    
    // Context Information
    source_system: {
      type: DataTypes.STRING,
      defaultValue: 'review_ai_system',
      comment: 'System that generated this event'
    },
    source_component: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Component that generated this event'
    },
    environment: {
      type: DataTypes.ENUM('production', 'staging', 'development', 'test'),
      allowNull: true,
    },
    
    // Timing and Sequence
    event_timestamp: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    event_date: {
      type: DataTypes.DATEONLY,
      defaultValue: DataTypes.NOW,
      comment: 'Date for easy daily aggregations'
    },
    event_hour: {
      type: DataTypes.INTEGER,
      validate: {
        min: 0,
        max: 23
      },
      comment: 'Hour of day for time-based analysis'
    },
    sequence_number: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Sequence number within a session or workflow'
    },
    
    // Aggregation Helpers
    daily_count: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      comment: 'Count for daily aggregations'
    },
    hourly_count: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      comment: 'Count for hourly aggregations'
    },
    
    // Business Metrics
    business_impact: {
      type: DataTypes.ENUM('positive', 'negative', 'neutral'),
      allowNull: true,
      comment: 'Impact on business metrics'
    },
    revenue_impact: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      comment: 'Estimated revenue impact'
    },
    conversion_impact: {
      type: DataTypes.DECIMAL(6, 4),
      allowNull: true,
      comment: 'Impact on conversion rate'
    },
    
    // Experiment and Testing
    experiment_id: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'A/B test or experiment identifier'
    },
    experiment_variant: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Experiment variant'
    },
    
    // Additional Metadata
    tags: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Tags for categorizing and filtering events'
    },
    metadata: {
      type: DataTypes.JSON,
      defaultValue: {},
      comment: 'Additional flexible metadata'
    },
    
    // Status and Lifecycle
    is_processed: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether event has been processed by analytics pipeline'
    },
    processed_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'When the event was processed'
    },
    retention_period_days: {
      type: DataTypes.INTEGER,
      defaultValue: 90,
      comment: 'How long to retain this event data'
    }
  }, {
    tableName: 'analytics_events',
    indexes: [
      {
        fields: ['event_type']
      },
      {
        fields: ['event_category']
      },
      {
        fields: ['event_timestamp']
      },
      {
        fields: ['event_date']
      },
      {
        fields: ['event_hour']
      },
      {
        fields: ['product_id']
      },
      {
        fields: ['user_id']
      },
      {
        fields: ['session_id']
      },
      {
        fields: ['severity']
      },
      {
        fields: ['source_system']
      },
      {
        fields: ['environment']
      },
      {
        fields: ['is_processed']
      },
      {
        fields: ['business_impact']
      },
      {
        fields: ['experiment_id']
      }
    ],
    hooks: {
      beforeCreate: (event) => {
        // Set event_date and event_hour from timestamp
        const timestamp = new Date(event.event_timestamp || new Date());
        event.event_date = timestamp.toISOString().split('T')[0];
        event.event_hour = timestamp.getHours();
        
        // Auto-set environment if not specified
        if (!event.environment) {
          event.environment = process.env.NODE_ENV || 'development';
        }
      }
    }
  });

  // Instance methods
  AnalyticsEvent.prototype.isError = function() {
    return this.error_code !== null || this.severity === 'critical' || this.severity === 'high';
  };

  AnalyticsEvent.prototype.getAgeInHours = function() {
    return (Date.now() - new Date(this.event_timestamp).getTime()) / (1000 * 60 * 60);
  };

  AnalyticsEvent.prototype.shouldRetain = function() {
    const ageInDays = this.getAgeInHours() / 24;
    return ageInDays < this.retention_period_days;
  };

  // Static methods for analytics
  AnalyticsEvent.getEventCounts = async function(eventType, timeframe = '24h') {
    const whereClause = { event_type: eventType };
    
    if (timeframe === '24h') {
      whereClause.event_timestamp = {
        [sequelize.Sequelize.Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000)
      };
    } else if (timeframe === '7d') {
      whereClause.event_timestamp = {
        [sequelize.Sequelize.Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      };
    }
    
    return await AnalyticsEvent.count({ where: whereClause });
  };

  AnalyticsEvent.getPerformanceMetrics = async function(timeframe = '24h') {
    const whereClause = {
      event_category: 'performance',
      processing_time_ms: { [sequelize.Sequelize.Op.not]: null }
    };
    
    if (timeframe === '24h') {
      whereClause.event_timestamp = {
        [sequelize.Sequelize.Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000)
      };
    }
    
    const events = await AnalyticsEvent.findAll({
      where: whereClause,
      attributes: ['processing_time_ms', 'tokens_consumed', 'cost_estimate']
    });
    
    if (events.length === 0) return null;
    
    const processingTimes = events.map(e => e.processing_time_ms).filter(Boolean);
    const tokenCounts = events.map(e => e.tokens_consumed).filter(Boolean);
    const costs = events.map(e => parseFloat(e.cost_estimate)).filter(Boolean);
    
    return {
      avg_processing_time_ms: processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length,
      max_processing_time_ms: Math.max(...processingTimes),
      min_processing_time_ms: Math.min(...processingTimes),
      total_tokens_consumed: tokenCounts.reduce((a, b) => a + b, 0),
      total_cost: costs.reduce((a, b) => a + b, 0),
      event_count: events.length
    };
  };

  AnalyticsEvent.getErrorRate = async function(timeframe = '24h') {
    const whereClause = {};
    
    if (timeframe === '24h') {
      whereClause.event_timestamp = {
        [sequelize.Sequelize.Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000)
      };
    }
    
    const totalEvents = await AnalyticsEvent.count({ where: whereClause });
    const errorEvents = await AnalyticsEvent.count({
      where: {
        ...whereClause,
        [sequelize.Sequelize.Op.or]: [
          { severity: ['critical', 'high'] },
          { error_code: { [sequelize.Sequelize.Op.not]: null } }
        ]
      }
    });
    
    return totalEvents > 0 ? errorEvents / totalEvents : 0;
  };

  AnalyticsEvent.getDailyStats = async function(days = 7) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    return await AnalyticsEvent.findAll({
      where: {
        event_date: {
          [sequelize.Sequelize.Op.gte]: startDate.toISOString().split('T')[0]
        }
      },
      attributes: [
        'event_date',
        'event_type',
        [sequelize.Sequelize.fn('COUNT', sequelize.Sequelize.col('id')), 'count'],
        [sequelize.Sequelize.fn('AVG', sequelize.Sequelize.col('processing_time_ms')), 'avg_processing_time'],
        [sequelize.Sequelize.fn('SUM', sequelize.Sequelize.col('tokens_consumed')), 'total_tokens']
      ],
      group: ['event_date', 'event_type'],
      order: [['event_date', 'DESC']]
    });
  };

  AnalyticsEvent.logAIAnalysis = async function(productId, data) {
    return await AnalyticsEvent.create({
      event_type: data.success ? 'ai_analysis_completed' : 'ai_analysis_failed',
      event_category: 'ai_system',
      event_name: 'Multi-Agent Review Analysis',
      product_id: productId,
      event_data: data,
      processing_time_ms: data.processing_time_ms,
      tokens_consumed: data.tokens_consumed,
      cost_estimate: data.cost_estimate,
      model_version: data.model_version,
      workflow_version: data.workflow_version,
      confidence_score: data.confidence_score,
      quality_score: data.quality_score,
      error_message: data.error_message,
      severity: data.success ? 'info' : 'high'
    });
  };

  AnalyticsEvent.cleanup = async function(retentionDays = 90) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
    
    const deletedCount = await AnalyticsEvent.destroy({
      where: {
        event_timestamp: {
          [sequelize.Sequelize.Op.lt]: cutoffDate
        },
        severity: ['info', 'low'] // Keep important events longer
      }
    });
    
    return deletedCount;
  };

  return AnalyticsEvent;
};

