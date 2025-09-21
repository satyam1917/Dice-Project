-- Enhanced Review Features Database Migration
-- This migration adds support for all new enhanced review features

-- Add new columns to existing reviews table
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS voice_input BOOLEAN DEFAULT FALSE;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS transcription_confidence DECIMAL(4,3);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS original_language VARCHAR(10);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS translated_text TEXT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS translated_title VARCHAR(500);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS translation_metadata JSON;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS searchable_terms JSON;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS key_phrases JSON;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS business_impact TEXT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS impact_score DECIMAL(4,3);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS theme_category VARCHAR(100);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS is_trending BOOLEAN DEFAULT FALSE;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS needs_attention BOOLEAN DEFAULT FALSE;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS click_count INTEGER DEFAULT 0;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS last_clicked_at TIMESTAMP;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS import_session_id VARCHAR(36);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS import_batch_id VARCHAR(36);

-- Create enhanced review themes table
CREATE TABLE IF NOT EXISTS enhanced_review_themes (
    id VARCHAR(36) PRIMARY KEY,
    product_id VARCHAR(36) NOT NULL,
    theme_name VARCHAR(200) NOT NULL,
    theme_category VARCHAR(100) NOT NULL,
    frequency INTEGER NOT NULL DEFAULT 0,
    frequency_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
    positive_mentions INTEGER NOT NULL DEFAULT 0,
    negative_mentions INTEGER NOT NULL DEFAULT 0,
    neutral_mentions INTEGER NOT NULL DEFAULT 0,
    sentiment_score DECIMAL(4,3) NOT NULL DEFAULT 0,
    business_impact TEXT,
    impact_score DECIMAL(4,3) NOT NULL DEFAULT 0,
    key_phrases JSON,
    is_active BOOLEAN DEFAULT TRUE,
    is_trending BOOLEAN DEFAULT FALSE,
    needs_attention BOOLEAN DEFAULT FALSE,
    click_count INTEGER DEFAULT 0,
    last_clicked_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Create review translations table
CREATE TABLE IF NOT EXISTS review_translations (
    id VARCHAR(36) PRIMARY KEY,
    review_id VARCHAR(36) NOT NULL,
    target_language VARCHAR(10) NOT NULL,
    translated_text TEXT NOT NULL,
    translated_title VARCHAR(500),
    translated_metadata JSON,
    translation_confidence DECIMAL(4,3) NOT NULL DEFAULT 0,
    translation_service VARCHAR(50) NOT NULL DEFAULT 'gemini-ai',
    translated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE,
    UNIQUE(review_id, target_language)
);

-- Create voice input sessions table
CREATE TABLE IF NOT EXISTS voice_input_sessions (
    id VARCHAR(36) PRIMARY KEY,
    product_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36),
    session_name VARCHAR(200),
    audio_file_path VARCHAR(500),
    audio_file_size INTEGER,
    audio_duration INTEGER,
    detected_language VARCHAR(10),
    transcription_text TEXT,
    transcription_confidence DECIMAL(4,3),
    language_confidence DECIMAL(4,3),
    processing_time_ms INTEGER,
    status VARCHAR(20) DEFAULT 'processing',
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Create data import sessions table
CREATE TABLE IF NOT EXISTS data_import_sessions (
    id VARCHAR(36) PRIMARY KEY,
    file_name VARCHAR(200) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INTEGER NOT NULL,
    file_type VARCHAR(20) NOT NULL,
    product_id VARCHAR(36),
    status VARCHAR(20) DEFAULT 'processing',
    progress_percentage DECIMAL(5,2) DEFAULT 0,
    total_items INTEGER DEFAULT 0,
    processed_items INTEGER DEFAULT 0,
    successful_items INTEGER DEFAULT 0,
    failed_items INTEGER DEFAULT 0,
    skipped_items INTEGER DEFAULT 0,
    error_message TEXT,
    import_options JSON,
    results JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- Create review search history table
CREATE TABLE IF NOT EXISTS review_search_history (
    id VARCHAR(36) PRIMARY KEY,
    product_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36),
    search_query TEXT NOT NULL,
    search_filters JSON,
    results_count INTEGER DEFAULT 0,
    search_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    session_id VARCHAR(36),
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Create theme click analytics table
CREATE TABLE IF NOT EXISTS theme_click_analytics (
    id VARCHAR(36) PRIMARY KEY,
    theme_id VARCHAR(36) NOT NULL,
    product_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36),
    click_type VARCHAR(20) DEFAULT 'view', -- view, expand, filter, export
    click_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    session_id VARCHAR(36),
    user_agent TEXT,
    ip_address VARCHAR(45),
    FOREIGN KEY (theme_id) REFERENCES enhanced_review_themes(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Create language statistics cache table
CREATE TABLE IF NOT EXISTS language_statistics_cache (
    id VARCHAR(36) PRIMARY KEY,
    product_id VARCHAR(36),
    language_code VARCHAR(10) NOT NULL,
    review_count INTEGER NOT NULL DEFAULT 0,
    percentage DECIMAL(5,2) NOT NULL DEFAULT 0,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE(product_id, language_code)
);

-- Create voice input statistics cache table
CREATE TABLE IF NOT EXISTS voice_input_statistics_cache (
    id VARCHAR(36) PRIMARY KEY,
    product_id VARCHAR(36),
    total_voice_reviews INTEGER DEFAULT 0,
    average_rating DECIMAL(3,2) DEFAULT 0,
    language_distribution JSON,
    rating_distribution JSON,
    monthly_trend JSON,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE(product_id)
);

-- Create review classification cache table
CREATE TABLE IF NOT EXISTS review_classification_cache (
    id VARCHAR(36) PRIMARY KEY,
    product_id VARCHAR(36) NOT NULL,
    classification_version VARCHAR(20) NOT NULL,
    classification_data JSON NOT NULL,
    total_reviews INTEGER NOT NULL,
    processing_time_ms INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE(product_id, classification_version)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_reviews_voice_input ON reviews(voice_input);
CREATE INDEX IF NOT EXISTS idx_reviews_original_language ON reviews(original_language);
CREATE INDEX IF NOT EXISTS idx_reviews_theme_category ON reviews(theme_category);
CREATE INDEX IF NOT EXISTS idx_reviews_is_trending ON reviews(is_trending);
CREATE INDEX IF NOT EXISTS idx_reviews_needs_attention ON reviews(needs_attention);
CREATE INDEX IF NOT EXISTS idx_reviews_import_session ON reviews(import_session_id);

CREATE INDEX IF NOT EXISTS idx_enhanced_themes_product ON enhanced_review_themes(product_id);
CREATE INDEX IF NOT EXISTS idx_enhanced_themes_category ON enhanced_review_themes(theme_category);
CREATE INDEX IF NOT EXISTS idx_enhanced_themes_frequency ON enhanced_review_themes(frequency);
CREATE INDEX IF NOT EXISTS idx_enhanced_themes_sentiment ON enhanced_review_themes(sentiment_score);
CREATE INDEX IF NOT EXISTS idx_enhanced_themes_active ON enhanced_review_themes(is_active);
CREATE INDEX IF NOT EXISTS idx_enhanced_themes_trending ON enhanced_review_themes(is_trending);

CREATE INDEX IF NOT EXISTS idx_translations_review ON review_translations(review_id);
CREATE INDEX IF NOT EXISTS idx_translations_language ON review_translations(target_language);

CREATE INDEX IF NOT EXISTS idx_voice_sessions_product ON voice_input_sessions(product_id);
CREATE INDEX IF NOT EXISTS idx_voice_sessions_user ON voice_input_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_voice_sessions_status ON voice_input_sessions(status);

CREATE INDEX IF NOT EXISTS idx_import_sessions_product ON data_import_sessions(product_id);
CREATE INDEX IF NOT EXISTS idx_import_sessions_status ON data_import_sessions(status);

CREATE INDEX IF NOT EXISTS idx_search_history_product ON review_search_history(product_id);
CREATE INDEX IF NOT EXISTS idx_search_history_user ON review_search_history(user_id);
CREATE INDEX IF NOT EXISTS idx_search_history_timestamp ON review_search_history(search_timestamp);

CREATE INDEX IF NOT EXISTS idx_theme_clicks_theme ON theme_click_analytics(theme_id);
CREATE INDEX IF NOT EXISTS idx_theme_clicks_product ON theme_click_analytics(product_id);
CREATE INDEX IF NOT EXISTS idx_theme_clicks_timestamp ON theme_click_analytics(click_timestamp);

-- Create triggers for automatic updates
CREATE TRIGGER IF NOT EXISTS update_reviews_updated_at
    AFTER UPDATE ON reviews
    FOR EACH ROW
    BEGIN
        UPDATE reviews SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_enhanced_themes_updated_at
    AFTER UPDATE ON enhanced_review_themes
    FOR EACH ROW
    BEGIN
        UPDATE enhanced_review_themes SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

-- Create views for easier querying
CREATE VIEW IF NOT EXISTS review_summary_view AS
SELECT 
    r.id,
    r.product_id,
    r.user_name,
    r.rating,
    r.title,
    r.text,
    r.language,
    r.original_language,
    r.translated_text,
    r.ai_sentiment,
    r.ai_sentiment_confidence,
    r.voice_input,
    r.transcription_confidence,
    r.theme_category,
    r.is_trending,
    r.needs_attention,
    r.click_count,
    r.review_date,
    r.created_at,
    p.name as product_name,
    p.category as product_category
FROM reviews r
LEFT JOIN products p ON r.product_id = p.id
WHERE r.moderation_status = 'approved' 
  AND r.is_spam = FALSE 
  AND r.is_inappropriate = FALSE;

CREATE VIEW IF NOT EXISTS theme_analytics_view AS
SELECT 
    t.id,
    t.product_id,
    t.theme_name,
    t.theme_category,
    t.frequency,
    t.frequency_percent,
    t.positive_mentions,
    t.negative_mentions,
    t.neutral_mentions,
    t.sentiment_score,
    t.business_impact,
    t.impact_score,
    t.key_phrases,
    t.is_active,
    t.is_trending,
    t.needs_attention,
    t.click_count,
    t.created_at,
    p.name as product_name,
    p.category as product_category,
    CASE 
        WHEN t.sentiment_score > 0.1 THEN 'positive'
        WHEN t.sentiment_score < -0.1 THEN 'negative'
        ELSE 'neutral'
    END as sentiment_category
FROM enhanced_review_themes t
LEFT JOIN products p ON t.product_id = p.id
WHERE t.is_active = TRUE;

-- Insert sample data for testing
INSERT OR IGNORE INTO enhanced_review_themes (
    id, product_id, theme_name, theme_category, frequency, frequency_percent,
    positive_mentions, negative_mentions, neutral_mentions, sentiment_score,
    business_impact, impact_score, key_phrases, is_active, is_trending
) VALUES 
(
    'theme-001', 
    (SELECT id FROM products LIMIT 1), 
    'Product Quality', 
    'quality', 
    25, 
    15.5,
    18, 3, 4, 0.65,
    'High customer satisfaction with product quality, leading to repeat purchases',
    0.8,
    '["good quality", "durable", "well made", "solid construction"]',
    TRUE, 
    TRUE
),
(
    'theme-002', 
    (SELECT id FROM products LIMIT 1), 
    'Delivery Speed', 
    'delivery', 
    20, 
    12.4,
    5, 12, 3, -0.35,
    'Delivery issues affecting customer satisfaction and brand perception',
    0.6,
    '["slow delivery", "late arrival", "shipping delay", "fast delivery"]',
    TRUE, 
    FALSE
),
(
    'theme-003', 
    (SELECT id FROM products LIMIT 1), 
    'Price Value', 
    'price', 
    30, 
    18.6,
    22, 4, 4, 0.45,
    'Good value for money perception driving purchase decisions',
    0.7,
    '["good price", "value for money", "affordable", "worth it"]',
    TRUE, 
    TRUE
);

-- Update existing reviews with sample enhanced data
UPDATE reviews 
SET 
    voice_input = CASE WHEN RANDOM() % 10 = 0 THEN TRUE ELSE FALSE END,
    transcription_confidence = CASE WHEN voice_input THEN 0.85 + (RANDOM() % 15) / 100.0 ELSE NULL END,
    original_language = CASE 
        WHEN language != 'en' THEN language 
        ELSE CASE RANDOM() % 10
            WHEN 0 THEN 'hi'
            WHEN 1 THEN 'bn'
            WHEN 2 THEN 'ta'
            WHEN 3 THEN 'te'
            WHEN 4 THEN 'ml'
            WHEN 5 THEN 'kn'
            WHEN 6 THEN 'gu'
            WHEN 7 THEN 'mr'
            WHEN 8 THEN 'pa'
            ELSE 'en'
        END
    END,
    searchable_terms = '["quality", "delivery", "price", "service"]',
    key_phrases = '["good product", "fast delivery", "worth the money"]',
    business_impact = 'Positive impact on customer satisfaction',
    impact_score = 0.5 + (RANDOM() % 50) / 100.0,
    theme_category = CASE RANDOM() % 4
        WHEN 0 THEN 'quality'
        WHEN 1 THEN 'delivery'
        WHEN 2 THEN 'price'
        ELSE 'service'
    END,
    is_trending = CASE WHEN RANDOM() % 5 = 0 THEN TRUE ELSE FALSE END,
    needs_attention = CASE WHEN RANDOM() % 10 = 0 THEN TRUE ELSE FALSE END,
    click_count = RANDOM() % 100,
    import_session_id = 'sample-import-001'
WHERE id IN (SELECT id FROM reviews LIMIT 50);

-- Create stored procedures for common operations
CREATE PROCEDURE IF NOT EXISTS update_theme_statistics(IN theme_id VARCHAR(36))
BEGIN
    DECLARE theme_frequency INTEGER;
    DECLARE total_reviews INTEGER;
    DECLARE positive_count INTEGER;
    DECLARE negative_count INTEGER;
    DECLARE neutral_count INTEGER;
    DECLARE sentiment_avg DECIMAL(4,3);
    
    -- Get theme frequency
    SELECT COUNT(*) INTO theme_frequency
    FROM reviews 
    WHERE theme_category = (SELECT theme_category FROM enhanced_review_themes WHERE id = theme_id);
    
    -- Get total reviews for percentage calculation
    SELECT COUNT(*) INTO total_reviews
    FROM reviews 
    WHERE product_id = (SELECT product_id FROM enhanced_review_themes WHERE id = theme_id)
    AND moderation_status = 'approved';
    
    -- Get sentiment counts
    SELECT 
        SUM(CASE WHEN ai_sentiment = 'positive' THEN 1 ELSE 0 END),
        SUM(CASE WHEN ai_sentiment = 'negative' THEN 1 ELSE 0 END),
        SUM(CASE WHEN ai_sentiment = 'neutral' THEN 1 ELSE 0 END),
        AVG(ai_sentiment_confidence)
    INTO positive_count, negative_count, neutral_count, sentiment_avg
    FROM reviews 
    WHERE theme_category = (SELECT theme_category FROM enhanced_review_themes WHERE id = theme_id)
    AND moderation_status = 'approved';
    
    -- Update theme statistics
    UPDATE enhanced_review_themes 
    SET 
        frequency = theme_frequency,
        frequency_percent = CASE WHEN total_reviews > 0 THEN (theme_frequency * 100.0 / total_reviews) ELSE 0 END,
        positive_mentions = COALESCE(positive_count, 0),
        negative_mentions = COALESCE(negative_count, 0),
        neutral_mentions = COALESCE(neutral_count, 0),
        sentiment_score = CASE 
            WHEN positive_count + negative_count + neutral_count > 0 
            THEN (positive_count - negative_count) * 1.0 / (positive_count + negative_count + neutral_count)
            ELSE 0 
        END,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = theme_id;
END;

-- Create function to calculate business impact score
CREATE FUNCTION IF NOT EXISTS calculate_business_impact_score(
    sentiment_score DECIMAL(4,3),
    frequency INTEGER,
    click_count INTEGER
) RETURNS DECIMAL(4,3)
BEGIN
    DECLARE impact_score DECIMAL(4,3);
    
    -- Base score from sentiment
    SET impact_score = ABS(sentiment_score) * 0.4;
    
    -- Add frequency component (normalized)
    SET impact_score = impact_score + LEAST(frequency / 100.0, 1.0) * 0.3;
    
    -- Add engagement component
    SET impact_score = impact_score + LEAST(click_count / 50.0, 1.0) * 0.3;
    
    -- Ensure score is between 0 and 1
    RETURN LEAST(GREATEST(impact_score, 0), 1);
END;

-- Create function to detect trending themes
CREATE FUNCTION IF NOT EXISTS is_theme_trending(
    theme_id VARCHAR(36),
    days_back INTEGER DEFAULT 7
) RETURNS BOOLEAN
BEGIN
    DECLARE recent_mentions INTEGER;
    DECLARE total_mentions INTEGER;
    DECLARE trend_ratio DECIMAL(4,3);
    
    -- Get recent mentions
    SELECT COUNT(*) INTO recent_mentions
    FROM reviews 
    WHERE theme_category = (SELECT theme_category FROM enhanced_review_themes WHERE id = theme_id)
    AND review_date >= DATE_SUB(CURRENT_DATE, INTERVAL days_back DAY)
    AND moderation_status = 'approved';
    
    -- Get total mentions
    SELECT frequency INTO total_mentions
    FROM enhanced_review_themes 
    WHERE id = theme_id;
    
    -- Calculate trend ratio
    SET trend_ratio = CASE 
        WHEN total_mentions > 0 THEN recent_mentions * 1.0 / total_mentions
        ELSE 0
    END;
    
    -- Theme is trending if recent mentions are more than 30% of total
    RETURN trend_ratio > 0.3;
END;

-- Create function to check if theme needs attention
CREATE FUNCTION IF NOT EXISTS theme_needs_attention(
    theme_id VARCHAR(36)
) RETURNS BOOLEAN
BEGIN
    DECLARE negative_ratio DECIMAL(4,3);
    DECLARE total_mentions INTEGER;
    DECLARE negative_mentions INTEGER;
    
    -- Get sentiment data
    SELECT 
        positive_mentions + negative_mentions + neutral_mentions,
        negative_mentions
    INTO total_mentions, negative_mentions
    FROM enhanced_review_themes 
    WHERE id = theme_id;
    
    -- Calculate negative ratio
    SET negative_ratio = CASE 
        WHEN total_mentions > 0 THEN negative_mentions * 1.0 / total_mentions
        ELSE 0
    END;
    
    -- Theme needs attention if more than 40% negative mentions
    RETURN negative_ratio > 0.4;
END;

-- Grant necessary permissions
-- Note: In production, these should be granted to specific database users
-- GRANT SELECT, INSERT, UPDATE, DELETE ON enhanced_review_themes TO 'app_user'@'%';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON review_translations TO 'app_user'@'%';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON voice_input_sessions TO 'app_user'@'%';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON data_import_sessions TO 'app_user'@'%';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON review_search_history TO 'app_user'@'%';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON theme_click_analytics TO 'app_user'@'%';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON language_statistics_cache TO 'app_user'@'%';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON voice_input_statistics_cache TO 'app_user'@'%';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON review_classification_cache TO 'app_user'@'%';

-- Create indexes for full-text search (if supported)
-- CREATE FULLTEXT INDEX IF NOT EXISTS idx_reviews_text_search ON reviews(text, title);
-- CREATE FULLTEXT INDEX IF NOT EXISTS idx_reviews_translated_search ON reviews(translated_text, translated_title);

COMMIT;
