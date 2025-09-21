# Enhanced Review System Documentation

## Overview

The Enhanced Review System is a comprehensive solution for Meesho that provides advanced review analysis, classification, translation, voice input, and data import capabilities. This system is designed to handle reviews in multiple Indian languages and provide actionable insights for business intelligence.

## Features

### 1. Advanced Review Classification

- **Keyword Extraction**: Automatically extracts key phrases and terms from reviews
- **Theme Categorization**: Groups reviews into meaningful categories (quality, delivery, price, service, features)
- **Sentiment Analysis**: Determines positive, negative, or neutral sentiment with confidence scores
- **Business Impact Assessment**: Evaluates the business impact of each theme
- **Trending Detection**: Identifies themes that are gaining or losing traction

### 2. Comprehensive Search System

- **Keyword Search**: Search reviews using keywords, phrases, or features
- **Advanced Filtering**: Filter by rating, sentiment, language, verification status, and category
- **Fuzzy Matching**: Find reviews even with slight variations in search terms
- **Categorized Results**: Organize search results by themes and categories
- **Pagination**: Handle large result sets efficiently

### 3. Multi-Language Translation

- **Indian Language Support**: Translate between 10 Indian languages (Hindi, Bengali, Tamil, Telugu, Malayalam, Kannada, Gujarati, Marathi, Punjabi) and English
- **Automatic Language Detection**: Detect the source language of reviews
- **Batch Translation**: Translate multiple reviews simultaneously
- **Quality Assessment**: Evaluate translation quality and confidence
- **Metadata Translation**: Translate titles, themes, and searchable terms

### 4. Voice Bot Integration

- **Speech-to-Text**: Convert voice input to text in multiple Indian languages
- **Audio File Processing**: Support for various audio formats (WAV, MP3, M4A, OGG, WebM)
- **Language Detection**: Automatically detect the language from audio
- **Review Creation**: Create reviews directly from voice input
- **Quality Validation**: Assess audio quality and transcription confidence

### 5. Data Import System

- **JSON Dataset Import**: Import large datasets of reviews and products
- **Batch Processing**: Process data in configurable batches
- **Progress Tracking**: Monitor import progress in real-time
- **Data Validation**: Validate and clean imported data
- **AI Analysis Triggering**: Automatically trigger AI analysis for imported data

### 6. Clickable Theme Analytics

- **Interactive Themes**: Click on themes to see detailed analysis
- **Sentiment Distribution**: View positive, negative, and neutral review counts
- **Key Phrases**: See the most important phrases for each theme
- **Business Impact**: Understand the business implications of each theme
- **Trending Analysis**: Identify which themes are trending up or down

## Architecture

### Backend Services

#### 1. AdvancedReviewClassifier

```javascript
// Location: backend/services/AdvancedReviewClassifier.js
// Purpose: Advanced keyword extraction and categorization
// Key Methods:
// - classifyReviews(reviews, productInfo)
// - searchReviews(productId, query, filters)
// - extractKeywords(text)
// - categorizeThemes(themes)
```

#### 2. LanguageTranslationService

```javascript
// Location: backend/services/LanguageTranslationService.js
// Purpose: Multi-language translation capabilities
// Key Methods:
// - translateReview(review, targetLanguage, options)
// - batchTranslateReviews(reviews, targetLanguage, options)
// - detectLanguage(text)
// - getLanguageStatistics(productId)
```

#### 3. VoiceBotService

```javascript
// Location: backend/services/VoiceBotService.js
// Purpose: Speech-to-text processing
// Key Methods:
// - processVoiceInput(audioFile, options)
// - transcribeAudio(audioFile, language)
// - createReviewFromVoice(productId, userId, text, rating, title, language)
// - getVoiceInputStatistics(productId)
```

#### 4. DataImportService

```javascript
// Location: backend/services/DataImportService.js
// Purpose: Dataset import and processing
// Key Methods:
// - importReviewDataset(filePath, options)
// - processImportData(jsonData, importSession, options)
// - validateJsonStructure(jsonData)
// - getImportStatistics()
```

### Database Schema

#### Enhanced Tables

1. **enhanced_review_themes**

   - Stores theme analysis results
   - Includes sentiment distribution, business impact, and trending data

2. **review_translations**

   - Stores translated versions of reviews
   - Supports multiple target languages per review

3. **voice_input_sessions**

   - Tracks voice input processing sessions
   - Stores audio metadata and transcription results

4. **data_import_sessions**

   - Manages dataset import operations
   - Tracks progress and results

5. **theme_click_analytics**
   - Tracks user interactions with themes
   - Provides analytics for UI optimization

### API Endpoints

#### Review Classification

```
GET /api/enhanced-reviews/product/:productId/classification
```

Returns advanced classification and categorization of reviews for a product.

#### Search Reviews

```
POST /api/enhanced-reviews/search
```

Search reviews using keywords and advanced filters.

#### Translate Reviews

```
POST /api/enhanced-reviews/translate
```

Translate reviews to target language.

#### Voice Input

```
POST /api/enhanced-reviews/voice-input
```

Process voice input and create reviews.

#### Import Dataset

```
POST /api/enhanced-reviews/import-dataset
```

Import review datasets from JSON files.

#### Clickable Themes

```
GET /api/enhanced-reviews/themes/:productId/clickable
```

Get themes with sentiment distribution for interactive UI.

#### Statistics

```
GET /api/enhanced-reviews/language-stats
GET /api/enhanced-reviews/voice-stats
GET /api/enhanced-reviews/supported-languages
GET /api/enhanced-reviews/voice-formats
```

## Frontend Components

### 1. EnhancedReviewSystem

```jsx
// Location: frontend/components/EnhancedReviewSystem.jsx
// Main component for the enhanced review interface
// Features:
// - Search bar with advanced filters
// - Theme summary with clickable themes
// - Review list with sentiment indicators
// - Translation controls
// - Voice input interface
// - Data import functionality
```

### 2. ThemeAnalytics

```jsx
// Location: frontend/components/ThemeAnalytics.jsx
// Advanced theme analysis and visualization
// Features:
// - Interactive theme cards
// - Sentiment distribution charts
// - Trending analysis
// - Business impact visualization
// - Export capabilities
```

## Installation and Setup

### Prerequisites

- Node.js 16+
- SQLite3
- Google Gemini API key
- Multer for file uploads

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Configure environment variables
npm run migrate
npm start
```

### Frontend Setup

```bash
cd frontend
npm install
npm start
```

### Environment Variables

```env
# Google Gemini API
GOOGLE_API_KEY=your_gemini_api_key

# Database
DATABASE_URL=sqlite:./data/meesho_reviews.db

# Server
PORT=3000
NODE_ENV=development

# Frontend
REACT_APP_API_URL=http://localhost:3000/api
```

## Usage Examples

### 1. Classify Reviews

```javascript
const classification = await AdvancedReviewClassifier.classifyReviews(
  reviews,
  productInfo
);
console.log(classification.themes);
console.log(classification.keywords);
console.log(classification.sentiment_analysis);
```

### 2. Search Reviews

```javascript
const searchResults = await AdvancedReviewClassifier.searchReviews(
  productId,
  "quality delivery",
  { rating: 4, sentiment: "positive" }
);
console.log(searchResults.categorized_results);
```

### 3. Translate Reviews

```javascript
const translation = await LanguageTranslationService.translateReview(
  review,
  "hi",
  { translateTitle: true }
);
console.log(translation.translated_text);
```

### 4. Process Voice Input

```javascript
const voiceResult = await VoiceBotService.processVoiceInput(audioFile, {
  language: "hi",
  productId: productId,
  createReview: true,
  reviewRating: 4,
});
console.log(voiceResult.transcription);
```

### 5. Import Dataset

```javascript
const importResult = await DataImportService.importReviewDataset(filePath, {
  productId: productId,
  autoCreateProducts: true,
  triggerAIAnalysis: true,
  translateReviews: false,
});
console.log(importResult.results.summary);
```

## Configuration

### AI Model Configuration

```javascript
// backend/config.js
module.exports = {
  ai: {
    model: "gemini-1.5-pro",
    temperature: 0.7,
    topP: 0.9,
    maxTokens: 2048,
  },
  classification: {
    minConfidence: 0.6,
    maxThemes: 20,
    trendingThreshold: 0.3,
  },
  translation: {
    batchSize: 5,
    qualityThreshold: 0.7,
  },
  voice: {
    maxFileSize: 10 * 1024 * 1024, // 10MB
    supportedFormats: ["wav", "mp3", "m4a", "ogg", "webm"],
  },
};
```

### Database Configuration

```javascript
// backend/models/index.js
const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: "sqlite",
  storage: "./data/meesho_reviews.db",
  logging: false,
  define: {
    timestamps: true,
    underscored: true,
  },
});
```

## Testing

### Run Tests

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test

# Integration tests
npm run test:integration
```

### Test Coverage

- Unit tests for all services
- Integration tests for API endpoints
- Performance tests for large datasets
- Error handling tests
- Data validation tests

## Performance Optimization

### Database Indexing

- Indexes on frequently queried columns
- Full-text search indexes
- Composite indexes for complex queries

### Caching

- Redis caching for frequently accessed data
- Theme statistics caching
- Language distribution caching

### Batch Processing

- Configurable batch sizes
- Rate limiting for API calls
- Progress tracking for long operations

## Security Considerations

### Input Validation

- Joi schema validation for all inputs
- File type validation for uploads
- Size limits for audio files

### Data Protection

- No sensitive data in logs
- Secure file upload handling
- Input sanitization

### Rate Limiting

- API rate limiting
- File upload limits
- Processing queue management

## Monitoring and Analytics

### Logging

- Winston logging with multiple transports
- Structured logging for better analysis
- Error tracking and alerting

### Metrics

- API response times
- Processing success rates
- User interaction analytics
- Theme click tracking

### Health Checks

- Database connectivity
- AI service availability
- File system access
- Memory usage monitoring

## Troubleshooting

### Common Issues

1. **Translation Failures**

   - Check Google API key
   - Verify language codes
   - Check rate limits

2. **Voice Processing Errors**

   - Verify audio file format
   - Check file size limits
   - Ensure proper audio quality

3. **Import Failures**

   - Validate JSON structure
   - Check file permissions
   - Monitor disk space

4. **Search Performance**
   - Check database indexes
   - Optimize query filters
   - Consider caching

### Debug Mode

```bash
NODE_ENV=development npm start
```

## Future Enhancements

### Planned Features

1. **Real-time Analytics Dashboard**

   - Live theme monitoring
   - Sentiment trend analysis
   - Business impact tracking

2. **Advanced AI Models**

   - Custom sentiment models
   - Domain-specific classification
   - Multi-modal analysis (text + images)

3. **Mobile App Integration**

   - React Native components
   - Offline voice processing
   - Push notifications

4. **API Rate Limiting**

   - User-based limits
   - Tiered access levels
   - Usage analytics

5. **Data Export**
   - Excel/CSV export
   - PDF reports
   - API data feeds

## Support and Maintenance

### Documentation

- API documentation with Swagger
- Component documentation with Storybook
- Database schema documentation

### Updates

- Regular dependency updates
- Security patches
- Feature enhancements

### Support

- GitHub issues for bug reports
- Documentation for common questions
- Community forums for discussions

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## Contact

For questions or support, please contact the development team or create an issue in the repository.
