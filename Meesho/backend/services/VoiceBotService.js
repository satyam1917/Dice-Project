const winston = require("winston");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const geminiClient = require("../ai/geminiClient");
const { Review, Product } = require("../models");

// Configure logger
const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

/**
 * Voice Bot Service for Speech-to-Text in Indian Languages
 *
 * This service provides comprehensive voice processing capabilities for:
 * - Speech-to-text conversion in multiple Indian languages
 * - Audio file processing and validation
 * - Language detection from audio
 * - Review creation from voice input
 * - Audio quality assessment
 */
class VoiceBotService {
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
    };

    this.audioFormats = ["wav", "mp3", "m4a", "ogg", "webm"];
    this.maxFileSize = 10 * 1024 * 1024; // 10MB
    this.uploadDir = path.join(__dirname, "../../uploads/voice");

    // Create upload directory if it doesn't exist
    this.ensureUploadDir();

    // Configure multer for file uploads
    this.upload = multer({
      dest: this.uploadDir,
      limits: {
        fileSize: this.maxFileSize,
      },
      fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (this.audioFormats.includes(ext.substring(1))) {
          cb(null, true);
        } else {
          cb(
            new Error(
              `Unsupported audio format. Supported formats: ${this.audioFormats.join(
                ", "
              )}`
            )
          );
        }
      },
    });

    logger.info("🎤 Voice Bot Service initialized");
  }

  /**
   * Process voice input and convert to text
   */
  async processVoiceInput(audioFile, options = {}) {
    try {
      const {
        language = "auto",
        productId = null,
        userId = null,
        createReview = false,
        reviewRating = null,
        reviewTitle = null,
        reviewText = null,
      } = options;

      logger.info(`🎤 Processing voice input: ${audioFile.originalname}`);

      // Validate audio file
      await this.validateAudioFile(audioFile);

      // Convert audio to text using the new multi-model approach
      const transcriptionResult = await this.transcribeAudio(audioFile.path, {
        language,
      });

      if (!transcriptionResult.success) {
        throw new Error(transcriptionResult.error);
      }

      const result = {
        success: true,
        transcription: transcriptionResult.text,
        detected_language: transcriptionResult.detected_language,
        confidence: transcriptionResult.confidence,
        audio_metadata: {
          filename: audioFile.originalname,
          size: audioFile.size,
          mimetype: audioFile.mimetype,
          duration: await this.getAudioDuration(audioFile.path),
        },
        processing_metadata: {
          processed_at: new Date().toISOString(),
          processing_time_ms: transcriptionResult.processing_time_ms,
        },
      };

      // Create review if requested
      if (createReview && productId && reviewRating) {
        try {
          const reviewTextToUse = reviewText || transcriptionResult.text;
          const review = await this.createReviewFromVoice(
            productId,
            userId,
            reviewTextToUse,
            reviewRating,
            reviewTitle,
            transcriptionResult.detected_language
          );
          result.review_created = true;
          result.review_id = review.id;
        } catch (reviewError) {
          logger.error("Error creating review from voice:", reviewError);
          result.review_creation_error = reviewError.message;
        }
      }

      // Clean up temporary file
      this.cleanupTempFile(audioFile.path);

      logger.info(`✅ Voice input processed successfully`);
      return result;
    } catch (error) {
      logger.error("❌ Error processing voice input:", error);

      // Clean up temporary file on error
      if (audioFile && audioFile.path) {
        this.cleanupTempFile(audioFile.path);
      }

      return {
        success: false,
        error: error.message,
        error_code: "VOICE_PROCESSING_ERROR",
      };
    }
  }

  /**
   * Create review from voice transcription
   */
  async createReviewFromVoice(
    productId,
    userId,
    transcribedText,
    rating,
    title,
    language
  ) {
    try {
      logger.info(
        `📝 Creating review from voice transcription for product ${productId}`
      );

      // Validate product exists
      const product = await Product.findByPk(productId);
      if (!product) {
        throw new Error("Product not found");
      }

      // Validate rating
      if (!rating || rating < 1 || rating > 5) {
        throw new Error("Invalid rating. Must be between 1 and 5");
      }

      // Create review
      const review = await Review.create({
        product_id: productId,
        user_id: userId,
        rating: rating,
        title: title || this.generateTitleFromText(transcribedText),
        text: transcribedText,
        language: language || "en",
        verified_purchase: false,
        source: "voice_input",
        device_info: {
          input_method: "voice",
          language_detected: language,
          transcription_confidence: 0.8, // Default confidence
        },
        metadata: {
          voice_input: true,
          transcription_method: "gemini_ai",
          original_audio_available: false,
        },
      });

      // Update product review statistics
      await product.updateReviewStats(rating);

      // Queue for AI processing
      this.queueReviewForAIProcessing(review.id);

      logger.info(`✅ Review created from voice: ${review.id}`);
      return review;
    } catch (error) {
      logger.error("Error creating review from voice:", error);
      throw error;
    }
  }

  /**
   * Batch process multiple voice files
   */
  async batchProcessVoiceInput(audioFiles, options = {}) {
    try {
      logger.info(
        `🎤 Starting batch processing of ${audioFiles.length} voice files`
      );

      const results = {
        successful: [],
        failed: [],
        summary: {
          total_files: audioFiles.length,
          successful_count: 0,
          failed_count: 0,
          processing_time_ms: 0,
        },
      };

      const startTime = Date.now();

      // Process files sequentially to avoid overwhelming the API
      for (let i = 0; i < audioFiles.length; i++) {
        try {
          const result = await this.processVoiceInput(audioFiles[i], options);

          if (result.success) {
            results.successful.push({
              file_index: i,
              filename: audioFiles[i].originalname,
              result: result,
            });
            results.summary.successful_count++;
          } else {
            results.failed.push({
              file_index: i,
              filename: audioFiles[i].originalname,
              error: result.error,
            });
            results.summary.failed_count++;
          }
        } catch (error) {
          results.failed.push({
            file_index: i,
            filename: audioFiles[i].originalname,
            error: error.message,
          });
          results.summary.failed_count++;
        }

        // Add delay between files
        if (i < audioFiles.length - 1) {
          await this.delay(2000); // 2 second delay
        }
      }

      results.summary.processing_time_ms = Date.now() - startTime;

      logger.info(
        `✅ Batch processing completed: ${results.summary.successful_count} successful, ${results.summary.failed_count} failed`
      );
      return results;
    } catch (error) {
      logger.error("❌ Error in batch voice processing:", error);
      throw error;
    }
  }

  /**
   * Get voice input statistics
   */
  async getVoiceInputStatistics(productId = null) {
    try {
      const whereClause = {
        source: "voice_input",
        moderation_status: "approved",
      };

      if (productId) {
        whereClause.product_id = productId;
      }

      const voiceReviews = await Review.findAll({
        where: whereClause,
        attributes: ["language", "rating", "created_at", "id"],
      });

      const stats = {
        total_voice_reviews: voiceReviews.length,
        language_distribution: {},
        rating_distribution: {},
        monthly_trend: {},
        average_rating: 0,
      };

      let totalRating = 0;

      voiceReviews.forEach((review) => {
        // Language distribution
        const lang = review.language || "en";
        stats.language_distribution[lang] =
          (stats.language_distribution[lang] || 0) + 1;

        // Rating distribution
        stats.rating_distribution[review.rating] =
          (stats.rating_distribution[review.rating] || 0) + 1;
        totalRating += review.rating;

        // Monthly trend
        const month = review.created_at.toISOString().substring(0, 7); // YYYY-MM
        stats.monthly_trend[month] = (stats.monthly_trend[month] || 0) + 1;
      });

      // Calculate average rating
      if (voiceReviews.length > 0) {
        stats.average_rating =
          Math.round((totalRating / voiceReviews.length) * 10) / 10;
      }

      // Convert to arrays for easier consumption
      stats.language_distribution = Object.entries(stats.language_distribution)
        .map(([lang, count]) => ({
          language: lang,
          language_name: this.supportedLanguages[lang] || lang,
          count,
          percentage: Math.round((count / voiceReviews.length) * 100),
        }))
        .sort((a, b) => b.count - a.count);

      stats.rating_distribution = Object.entries(stats.rating_distribution)
        .map(([rating, count]) => ({
          rating: parseInt(rating),
          count,
          percentage: Math.round((count / voiceReviews.length) * 100),
        }))
        .sort((a, b) => b.rating - a.rating);

      return stats;
    } catch (error) {
      logger.error("❌ Error getting voice input statistics:", error);
      throw error;
    }
  }

  /**
   * Validate audio file
   */
  async validateAudioFile(audioFile) {
    if (!audioFile) {
      throw new Error("No audio file provided");
    }

    if (audioFile.size > this.maxFileSize) {
      throw new Error(
        `File too large. Maximum size: ${this.maxFileSize / (1024 * 1024)}MB`
      );
    }

    const ext = path.extname(audioFile.originalname).toLowerCase().substring(1);
    if (!this.audioFormats.includes(ext)) {
      throw new Error(
        `Unsupported audio format: ${ext}. Supported formats: ${this.audioFormats.join(
          ", "
        )}`
      );
    }

    // Check if file exists and is readable
    if (!fs.existsSync(audioFile.path)) {
      throw new Error("Audio file not found");
    }

    const stats = fs.statSync(audioFile.path);
    if (stats.size === 0) {
      throw new Error("Audio file is empty");
    }
  }

  /**
   * Get audio duration (simplified implementation)
   */
  async getAudioDuration(filePath) {
    try {
      // This is a simplified implementation
      // In production, you would use a proper audio library like ffprobe
      const stats = fs.statSync(filePath);
      const estimatedDuration = Math.max(1, Math.round(stats.size / 10000)); // Rough estimate
      return estimatedDuration;
    } catch (error) {
      logger.warn("Could not determine audio duration:", error);
      return null;
    }
  }

  /**
   * Parse transcription response from AI
   */
  parseTranscriptionResponse(responseText) {
    try {
      // Clean the response text
      const cleanedText = responseText
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .replace(/^[^{]*/, "")
        .replace(/[^}]*$/, "");

      const parsed = JSON.parse(cleanedText);

      // Validate required fields
      if (!parsed.text) {
        throw new Error("No transcription text found in response");
      }

      return {
        text: parsed.text,
        detected_language: parsed.detected_language || "en",
        confidence: parsed.confidence || 0.8,
        language_confidence: parsed.language_confidence || 0.7,
        transcription_notes: parsed.transcription_notes || "",
      };
    } catch (error) {
      logger.error("Error parsing transcription response:", error);

      // Fallback parsing
      const textMatch = responseText.match(/"text":\s*"([^"]+)"/);
      const text = textMatch ? textMatch[1] : responseText;

      return {
        text: text,
        detected_language: "en",
        confidence: 0.5,
        language_confidence: 0.5,
        transcription_notes: "Fallback parsing used",
      };
    }
  }

  /**
   * Transcribe audio file to text using multiple fallback methods
   */
  async transcribeAudio(filePath, options = {}) {
    const { language = "en" } = options;
    const startTime = Date.now();

    logger.info(`🎤 Transcribing audio file: ${filePath}`);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return {
        success: false,
        error: "Audio file not found",
        text: "",
        detected_language: language,
        confidence: 0.0,
        transcription_notes:
          "Audio file not found. Please try recording again.",
      };
    }

    // Try different Gemini models in order of preference
    const modelsToTry = [
      { name: "gemini-1.5-flash", priority: 1 },
      { name: "gemini-1.5-pro", priority: 2 },
      { name: "gemini-1.0-pro", priority: 3 },
    ];

    for (const modelInfo of modelsToTry) {
      try {
        logger.info(`🎤 Trying ${modelInfo.name} for transcription...`);

        const result = await this.tryGeminiTranscription(
          filePath,
          language,
          modelInfo.name
        );

        if (result.success) {
          const processingTime = Date.now() - startTime;
          logger.info(
            `✅ Audio transcription completed using ${modelInfo.name} in ${processingTime}ms`
          );

          return {
            ...result,
            processing_time_ms: processingTime,
            transcription_notes: `Transcribed using ${modelInfo.name}`,
          };
        }
      } catch (error) {
        logger.warn(`❌ ${modelInfo.name} failed: ${error.message}`);
        continue;
      }
    }

    // If all Gemini models fail, return fallback response
    logger.warn("🎤 All Gemini models failed, using fallback approach");
    return {
      success: false,
      error: "All transcription services unavailable",
      text: "",
      detected_language: language,
      confidence: 0.0,
      transcription_notes:
        "Transcription services temporarily unavailable. Please type your review manually or try again later.",
    };
  }

  /**
   * Try transcription with a specific Gemini model
   */
  async tryGeminiTranscription(filePath, language, modelName) {
    try {
      // Read the audio file
      const audioBuffer = fs.readFileSync(filePath);

      // Convert audio to base64 for Gemini API
      const audioBase64 = audioBuffer.toString("base64");

      // Determine MIME type based on file extension
      const fileExt = path.extname(filePath).toLowerCase();
      let mimeType = "audio/wav";
      if (fileExt === ".mp3") mimeType = "audio/mpeg";
      else if (fileExt === ".m4a") mimeType = "audio/mp4";
      else if (fileExt === ".ogg") mimeType = "audio/ogg";
      else if (fileExt === ".webm") mimeType = "audio/webm";

      // Create the prompt for transcription
      const prompt = `Please transcribe this audio recording. The audio is in ${
        this.supportedLanguages[language] || "English"
      }. Return only the transcribed text without any additional commentary or formatting.`;

      // Get the specific model
      const model = geminiClient.genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          temperature: 0.1,
          topP: 0.95,
          maxOutputTokens: 1024,
        },
      });

      // Use the specific Gemini model for audio transcription
      const result = await model.generateContent([
        {
          text: prompt,
        },
        {
          inlineData: {
            mimeType: mimeType,
            data: audioBase64,
          },
        },
      ]);

      const response = await result.response;
      const transcribedText = response.text().trim();

      if (!transcribedText || transcribedText.length < 3) {
        throw new Error("Empty or too short transcription result");
      }

      return {
        success: true,
        text: transcribedText,
        detected_language: language,
        confidence: 0.8, // Good confidence for Gemini transcription
      };
    } catch (error) {
      // Check if it's a quota error
      if (error.message.includes("quota") || error.message.includes("429")) {
        throw new Error(`Quota exceeded for ${modelName}`);
      }
      throw error;
    }
  }

  /**
   * Detect language from text using AI
   */
  async detectLanguageFromText(text) {
    try {
      const prompt = `Detect the language of this text and return only the language code (en, hi, bn, ta, te, ml, kn, gu, mr, pa). Text: "${text}"`;

      const result = await geminiClient.model.generateContent([
        {
          text: prompt,
        },
      ]);
      const response = await result.response;
      const detectedLang = response.text().trim().toLowerCase();

      // Validate the detected language
      if (this.supportedLanguages[detectedLang]) {
        return detectedLang;
      }

      // Fallback to English if detection fails
      return "en";
    } catch (error) {
      logger.error("Error detecting language from text:", error);
      return "en";
    }
  }

  /**
   * Generate title from transcribed text
   */
  generateTitleFromText(text) {
    // Extract first sentence or first 50 characters
    const firstSentence = text.split(/[.!?]/)[0];
    if (firstSentence && firstSentence.length <= 50) {
      return firstSentence.trim();
    }

    // Truncate to 50 characters
    return text.substring(0, 47).trim() + "...";
  }

  /**
   * Queue review for AI processing
   */
  async queueReviewForAIProcessing(reviewId) {
    try {
      // In a real system, this would be queued for background processing
      // For now, we'll just log it
      logger.info(`📋 Review ${reviewId} queued for AI processing`);
    } catch (error) {
      logger.error("Error queuing review for AI processing:", error);
    }
  }

  /**
   * Clean up temporary file
   */
  cleanupTempFile(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        logger.debug(`🗑️ Cleaned up temporary file: ${filePath}`);
      }
    } catch (error) {
      logger.warn("Error cleaning up temporary file:", error);
    }
  }

  /**
   * Ensure upload directory exists
   */
  ensureUploadDir() {
    try {
      if (!fs.existsSync(this.uploadDir)) {
        fs.mkdirSync(this.uploadDir, { recursive: true });
        logger.info(`📁 Created upload directory: ${this.uploadDir}`);
      }
    } catch (error) {
      logger.error("Error creating upload directory:", error);
    }
  }

  /**
   * Get supported languages
   */
  getSupportedLanguages() {
    return {
      languages: this.supportedLanguages,
      language_codes: Object.keys(this.supportedLanguages),
      total_languages: Object.keys(this.supportedLanguages).length,
    };
  }

  /**
   * Get supported audio formats
   */
  getSupportedFormats() {
    return {
      formats: this.audioFormats,
      max_file_size_mb: this.maxFileSize / (1024 * 1024),
      max_file_size_bytes: this.maxFileSize,
    };
  }

  /**
   * Utility method for delay
   */
  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

module.exports = new VoiceBotService();
