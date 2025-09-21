const winston = require("winston");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const geminiClient = require("../ai/geminiClient");
const { Review, Product, AnalyticsEvent } = require("../models");

const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

class EnhancedVoiceService {
  constructor() {
    this.supportedLanguages = {
      en: "English",
      hi: "Hindi",
      bn: "Bengali", 
      ta: "Tamil",
      te: "Telugu",
      ml: "Malayalam",
      kn: "Kannada",
      gu: "Gujarati",
      mr: "Marathi",
      pa: "Punjabi",
      or: "Odia",
      as: "Assamese"
    };
    
    this.audioFormats = ["wav", "mp3", "m4a", "ogg", "webm", "flac"];
    this.maxFileSize = 25 * 1024 * 1024; // 25MB
    this.uploadDir = path.join(__dirname, "../../uploads/voice");
    this.ensureUploadDir();
    
    this.upload = multer({
      dest: this.uploadDir,
      limits: { fileSize: this.maxFileSize },
      fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase().substring(1);
        if (this.audioFormats.includes(ext)) {
          cb(null, true);
        } else {
          cb(new Error(`Unsupported audio format: ${ext}`), false);
        }
      }
    });
    
    logger.info("🎤 Enhanced Voice Service initialized with Indian language support");
  }

  async processVoiceReview(audioFile, productId, userId, options = {}) {
    try {
      const startTime = Date.now();
      
      // Validate audio file
      await this.validateAudioFile(audioFile);
      
      // Detect language if not specified
      const language = options.language || "auto";
      
      // Transcribe audio
      const transcription = await this.transcribeAudio(audioFile, language);
      
      if (!transcription.text || transcription.text.trim().length < 10) {
        throw new Error("Transcription too short or empty");
      }
      
      // Extract rating from voice
      const rating = await this.extractRatingFromVoice(transcription.text);
      
      // Generate title from content
      const title = this.generateTitleFromText(transcription.text);
      
      // Create review
      const review = await this.createReviewFromVoice(
        productId,
        userId,
        transcription.text,
        rating,
        title,
        transcription.language || "en"
      );
      
      // Track analytics
      await AnalyticsEvent.create({
        event_type: "voice_review_created",
        event_category: "user_behavior",
        event_name: "Voice Review Created",
        product_id: productId,
        event_data: {
          language: transcription.language || "en",
          rating: rating,
          transcription_length: transcription.text.length,
          processing_time_ms: Date.now() - startTime,
          voice_timestamp: new Date().toISOString(),
        },
      });
      
      return {
        success: true,
        review: review,
        transcription: transcription,
        metadata: {
          language: transcription.language || "en",
          rating: rating,
          title: title,
          processing_time_ms: Date.now() - startTime,
        }
      };
      
    } catch (error) {
      logger.error(`❌ Error processing voice review: ${error.message}`, { stack: error.stack });
      throw error;
    } finally {
      // Cleanup temp file
      if (audioFile && audioFile.path) {
        this.cleanupTempFile(audioFile.path);
      }
    }
  }

  async transcribeAudio(audioFile, language = "auto") {
    try {
      const audioBuffer = fs.readFileSync(audioFile.path);
      const base64Audio = audioBuffer.toString("base64");
      
      // Use Gemini for transcription with language detection
      const prompt = `Transcribe this audio to text. 
      
      Instructions:
      - If the audio is in Hindi, Bengali, Tamil, Telugu, Malayalam, Kannada, Gujarati, Marathi, Punjabi, Odia, or Assamese, transcribe it in that language
      - If the audio is in English, transcribe it in English
      - Detect the language automatically if not specified
      - Return the transcription in JSON format: {"text": "transcribed text", "language": "detected_language_code"}
      - Be accurate with Indian language pronunciations and regional accents
      - Include punctuation and proper sentence structure
      
      Audio file: ${audioFile.originalname}
      Expected language: ${language === "auto" ? "auto-detect" : this.supportedLanguages[language]}`;

      const response = await geminiClient.model.generateContent([
        {
          text: prompt
        },
        {
          inlineData: {
            data: base64Audio,
            mimeType: audioFile.mimetype || "audio/wav"
          }
        }
      ]);

      const responseText = response.response.text();
      
      // Parse JSON response
      try {
        const parsed = JSON.parse(responseText);
        return {
          text: parsed.text || responseText,
          language: parsed.language || "en",
          confidence: parsed.confidence || 0.8
        };
      } catch (parseError) {
        // If JSON parsing fails, return the raw text
        return {
          text: responseText,
          language: language === "auto" ? "en" : language,
          confidence: 0.7
        };
      }
      
    } catch (error) {
      logger.error(`❌ Error transcribing audio: ${error.message}`, { stack: error.stack });
      throw new Error(`Transcription failed: ${error.message}`);
    }
  }

  async extractRatingFromVoice(text) {
    try {
      const prompt = `Analyze this review text and extract the rating (1-5 stars).
      
      Rules:
      - Look for explicit ratings like "5 stars", "4/5", "excellent", "terrible"
      - Look for sentiment indicators: "amazing", "great", "good", "okay", "bad", "awful"
      - Look for Indian language equivalents: "बहुत अच्छा" (very good), "खराब" (bad), "औसत" (average)
      - Return only the number (1-5)
      - If unclear, default to 3
      
      Review text: "${text}"
      
      Rating:`;

      const response = await geminiClient.model.generateContent(prompt);
      const ratingText = response.response.text().trim();
      
      // Extract number from response
      const ratingMatch = ratingText.match(/(\d+)/);
      const rating = ratingMatch ? parseInt(ratingMatch[1]) : 3;
      
      return Math.max(1, Math.min(5, rating));
      
    } catch (error) {
      logger.error(`❌ Error extracting rating: ${error.message}`);
      return 3; // Default rating
    }
  }

  async createReviewFromVoice(productId, userId, text, rating, title, language) {
    try {
      const reviewData = {
        id: uuidv4(),
        product_id: productId,
        user_id: userId,
        rating: rating,
        title: title,
        text: text,
        language: language,
        source: "voice",
        moderation_status: "approved",
        ai_processed: false
      };

      const review = await Review.create(reviewData);
      
      // Queue for AI processing
      await this.queueReviewForAIProcessing(review.id);
      
      logger.info(`✅ Voice review created: ${review.id}`);
      return review;
      
    } catch (error) {
      logger.error(`❌ Error creating voice review: ${error.message}`, { stack: error.stack });
      throw error;
    }
  }

  async queueReviewForAIProcessing(reviewId) {
    try {
      // This would typically add to a queue for background processing
      // For now, we'll just log it
      logger.info(`🔄 Queued review ${reviewId} for AI processing`);
    } catch (error) {
      logger.error(`❌ Error queueing review for AI processing: ${error.message}`);
    }
  }

  generateTitleFromText(text) {
    // Extract first sentence or first 50 characters as title
    const sentences = text.split(/[.!?]/);
    const firstSentence = sentences[0]?.trim();
    
    if (firstSentence && firstSentence.length <= 100) {
      return firstSentence;
    }
    
    return text.substring(0, 50).trim() + (text.length > 50 ? "..." : "");
  }

  async validateAudioFile(audioFile) {
    if (!audioFile) {
      throw new Error("No audio file provided");
    }
    
    if (audioFile.size > this.maxFileSize) {
      throw new Error(`File too large. Maximum size: ${this.maxFileSize / (1024 * 1024)}MB`);
    }
    
    const ext = path.extname(audioFile.originalname).toLowerCase().substring(1);
    if (!this.audioFormats.includes(ext)) {
      throw new Error(`Unsupported format: ${ext}. Supported: ${this.audioFormats.join(", ")}`);
    }
  }

  cleanupTempFile(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        logger.info(`🗑️ Cleaned up temp file: ${filePath}`);
      }
    } catch (error) {
      logger.error(`❌ Error cleaning up temp file: ${error.message}`);
    }
  }

  ensureUploadDir() {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
      logger.info(`📁 Created upload directory: ${this.uploadDir}`);
    }
  }

  getSupportedLanguages() {
    return this.supportedLanguages;
  }

  getSupportedFormats() {
    return this.audioFormats;
  }

  getUploadMiddleware() {
    return this.upload;
  }
}

module.exports = new EnhancedVoiceService();
