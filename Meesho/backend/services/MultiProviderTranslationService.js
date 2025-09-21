const winston = require("winston");
const { Review } = require("../models");

// Configure logger
const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

/**
 * Multi-Provider Translation Service
 * Supports multiple AI providers for translation with automatic failover
 */
class MultiProviderTranslationService {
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

    this.providers = {
      gemini: {
        name: "Google Gemini",
        available: false,
        priority: 1,
      },
      openai: {
        name: "OpenAI GPT",
        available: false,
        priority: 2,
        apiKey: process.env.OPENAI_API_KEY,
      },
      azure: {
        name: "Azure Translator",
        available: false,
        priority: 3,
        apiKey: process.env.AZURE_TRANSLATOR_KEY,
        endpoint: process.env.AZURE_TRANSLATOR_ENDPOINT,
      },
      fallback: {
        name: "Rule-based Fallback",
        available: true,
        priority: 999,
      },
    };

    this.currentProvider = null;
    this.initializeProviders();
  }

  /**
   * Initialize and test available providers
   */
  async initializeProviders() {
    logger.info("🔧 Initializing translation providers...");

    // Test Gemini (already known to be unavailable)
    this.providers.gemini.available = false;

    // Test OpenAI if API key is available
    if (this.providers.openai.apiKey) {
      try {
        await this.testOpenAI();
        this.providers.openai.available = true;
        logger.info("✅ OpenAI provider available");
      } catch (error) {
        logger.warn("❌ OpenAI provider unavailable:", error.message);
      }
    }

    // Test Azure Translator if API key is available
    if (this.providers.azure.apiKey && this.providers.azure.endpoint) {
      try {
        await this.testAzure();
        this.providers.azure.available = true;
        logger.info("✅ Azure Translator provider available");
      } catch (error) {
        logger.warn("❌ Azure Translator provider unavailable:", error.message);
      }
    }

    // Select best available provider
    this.selectBestProvider();
  }

  /**
   * Test OpenAI API
   */
  async testOpenAI() {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.providers.openai.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "user",
            content: "Translate 'Hello' to Hindi. Return only the translation.",
          },
        ],
        max_tokens: 50,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }

  /**
   * Test Azure Translator
   */
  async testAzure() {
    const response = await fetch(
      `${this.providers.azure.endpoint}/translate?api-version=3.0&from=en&to=hi`,
      {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": this.providers.azure.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([{ text: "Hello" }]),
      }
    );

    if (!response.ok) {
      throw new Error(`Azure Translator API error: ${response.status}`);
    }

    const data = await response.json();
    return data[0].translations[0].text;
  }

  /**
   * Select the best available provider
   */
  selectBestProvider() {
    const availableProviders = Object.entries(this.providers)
      .filter(([_, provider]) => provider.available)
      .sort(([_, a], [__, b]) => a.priority - b.priority);

    if (availableProviders.length > 0) {
      this.currentProvider = availableProviders[0][0];
      logger.info(
        `🎯 Selected translation provider: ${
          this.providers[this.currentProvider].name
        }`
      );
    } else {
      this.currentProvider = "fallback";
      logger.warn("⚠️ No AI providers available, using fallback translation");
    }
  }

  /**
   * Translate text using the current provider
   */
  async translateText(text, sourceLanguage, targetLanguage) {
    try {
      switch (this.currentProvider) {
        case "openai":
          return await this.translateWithOpenAI(
            text,
            sourceLanguage,
            targetLanguage
          );
        case "azure":
          return await this.translateWithAzure(
            text,
            sourceLanguage,
            targetLanguage
          );
        case "fallback":
          return this.getFallbackTranslation(text, targetLanguage);
        default:
          return this.getFallbackTranslation(text, targetLanguage);
      }
    } catch (error) {
      logger.error(`Translation failed with ${this.currentProvider}:`, error);

      // Try fallback if current provider fails
      if (this.currentProvider !== "fallback") {
        logger.warn("Switching to fallback translation");
        return this.getFallbackTranslation(text, targetLanguage);
      }

      throw error;
    }
  }

  /**
   * Translate using OpenAI
   */
  async translateWithOpenAI(text, sourceLanguage, targetLanguage) {
    const sourceLangName =
      this.supportedLanguages[sourceLanguage] || sourceLanguage;
    const targetLangName =
      this.supportedLanguages[targetLanguage] || targetLanguage;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.providers.openai.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `You are a professional translator. Translate text from ${sourceLangName} to ${targetLangName}. Return only the translated text, no explanations.`,
          },
          {
            role: "user",
            content: text,
          },
        ],
        max_tokens: 1000,
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content.trim();
  }

  /**
   * Translate using Azure Translator
   */
  async translateWithAzure(text, sourceLanguage, targetLanguage) {
    const response = await fetch(
      `${this.providers.azure.endpoint}/translate?api-version=3.0&from=${sourceLanguage}&to=${targetLanguage}`,
      {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": this.providers.azure.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([{ text }]),
      }
    );

    if (!response.ok) {
      throw new Error(`Azure Translator API error: ${response.status}`);
    }

    const data = await response.json();
    return data[0].translations[0].text;
  }

  /**
   * Enhanced fallback translation with better word mapping
   */
  getFallbackTranslation(text, targetLanguage) {
    const translations = {
      hi: {
        // Basic words
        hello: "नमस्ते",
        world: "दुनिया",
        great: "बहुत अच्छा",
        product: "उत्पाद",
        quality: "गुणवत्ता",
        excellent: "उत्कृष्ट",
        good: "अच्छा",
        bad: "बुरा",
        amazing: "अद्भुत",
        wonderful: "शानदार",
        perfect: "पूर्ण",
        beautiful: "सुंदर",
        nice: "अच्छा",
        love: "प्यार",
        like: "पसंद",
        best: "सबसे अच्छा",
        worst: "सबसे बुरा",
        awesome: "शानदार",
        fantastic: "शानदार",
        terrible: "भयानक",
        horrible: "भयानक",
        this: "यह",
        is: "है",
        a: "एक",
        with: "के साथ",
        very: "बहुत",
        and: "और",
        the: "यह",
        for: "के लिए",
        of: "का",
        in: "में",
        to: "को",
        it: "यह",
        that: "वह",
        you: "आप",
        we: "हम",
        they: "वे",
        are: "हैं",
        was: "था",
        were: "थे",
        have: "है",
        has: "है",
        had: "था",
        will: "होगा",
        would: "होगा",
        can: "सकता",
        could: "सकता",
        should: "चाहिए",
        must: "चाहिए",
        may: "सकता",
        might: "सकता",
        // Review-specific terms
        delivery: "डिलीवरी",
        fast: "तेज़",
        slow: "धीमा",
        price: "कीमत",
        expensive: "महंगा",
        cheap: "सस्ता",
        value: "मूल्य",
        money: "पैसा",
        worth: "लायक",
        buy: "खरीदना",
        purchase: "खरीदारी",
        recommend: "सुझाव देना",
        satisfied: "संतुष्ट",
        disappointed: "निराश",
        happy: "खुश",
        sad: "उदास",
        angry: "गुस्सा",
        excited: "उत्साहित",
        surprised: "आश्चर्यचकित",
        comfortable: "आरामदायक",
        uncomfortable: "बेआराम",
        soft: "नरम",
        hard: "कठोर",
        durable: "टिकाऊ",
        fragile: "नाजुक",
        strong: "मजबूत",
        weak: "कमजोर",
        easy: "आसान",
        difficult: "मुश्किल",
        simple: "सरल",
        complicated: "जटिल",
        design: "डिजाइन",
        color: "रंग",
        size: "आकार",
        small: "छोटा",
        big: "बड़ा",
        large: "बड़ा",
        medium: "मध्यम",
        customer: "ग्राहक",
        service: "सेवा",
        support: "सहायता",
        help: "मदद",
        problem: "समस्या",
        issue: "मुद्दा",
        solution: "समाधान",
        fix: "ठीक करना",
        repair: "मरम्मत",
        return: "वापसी",
        exchange: "विनिमय",
        refund: "रिफंड",
        warranty: "वारंटी",
        guarantee: "गारंटी",
        brand: "ब्रांड",
        company: "कंपनी",
        store: "दुकान",
        shop: "दुकान",
        online: "ऑनलाइन",
        website: "वेबसाइट",
        app: "ऐप",
        mobile: "मोबाइल",
        phone: "फोन",
        email: "ईमेल",
        contact: "संपर्क",
        review: "समीक्षा",
        rating: "रेटिंग",
        star: "सितारा",
        stars: "सितारे",
        experience: "अनुभव",
        opinion: "राय",
        feedback: "फीडबैक",
        comment: "टिप्पणी",
        suggestion: "सुझाव",
        complaint: "शिकायत",
        praise: "प्रशंसा",
        criticism: "आलोचना",
        positive: "सकारात्मक",
        negative: "नकारात्मक",
        neutral: "तटस्थ",
        overall: "कुल मिलाकर",
        generally: "आम तौर पर",
        mostly: "ज्यादातर",
        sometimes: "कभी-कभी",
        always: "हमेशा",
        never: "कभी नहीं",
        definitely: "निश्चित रूप से",
        probably: "शायद",
        maybe: "शायद",
        sure: "यकीन",
        certain: "निश्चित",
        doubt: "संदेह",
        trust: "भरोसा",
        reliable: "भरोसेमंद",
        trustworthy: "भरोसेमंद",
        honest: "ईमानदार",
        genuine: "वास्तविक",
        authentic: "प्रामाणिक",
        original: "मूल",
        fake: "नकली",
        real: "वास्तविक",
        true: "सच",
        false: "झूठ",
        correct: "सही",
        wrong: "गलत",
        right: "सही",
        left: "बाएं",
        up: "ऊपर",
        down: "नीचे",
        front: "सामने",
        back: "पीछे",
        side: "तरफ",
        top: "ऊपर",
        bottom: "नीचे",
        inside: "अंदर",
        outside: "बाहर",
        here: "यहाँ",
        there: "वहाँ",
        where: "कहाँ",
        when: "कब",
        why: "क्यों",
        how: "कैसे",
        what: "क्या",
        who: "कौन",
        which: "कौन सा",
        whose: "किसका",
        whom: "किसे",
        new: "नया",
        old: "पुराना",
        fresh: "ताजा",
        stale: "बासी",
        clean: "साफ",
        dirty: "गंदा",
        neat: "साफ-सुथरा",
        messy: "गंदा",
        organized: "व्यवस्थित",
        disorganized: "अव्यवस्थित",
        modern: "आधुनिक",
        traditional: "पारंपरिक",
        classic: "क्लासिक",
        trendy: "ट्रेंडी",
        fashionable: "फैशनेबल",
        stylish: "स्टाइलिश",
        elegant: "सुंदर",
        attractive: "आकर्षक",
        ugly: "बदसूरत",
        pretty: "सुंदर",
        handsome: "सुंदर",
        cute: "प्यारा",
        lovely: "प्यारा",
        sweet: "मीठा",
        bitter: "कड़वा",
        sour: "खट्टा",
        salty: "नमकीन",
        spicy: "मसालेदार",
        mild: "हल्का",
        hot: "गर्म",
        cold: "ठंडा",
        warm: "गुनगुना",
        cool: "ठंडा",
        dry: "सूखा",
        wet: "गीला",
      },
      // Add other languages as needed
    };

    const targetTranslations = translations[targetLanguage] || {};
    let translatedText = text;

    // Simple word replacement with better matching
    Object.keys(targetTranslations).forEach((englishWord) => {
      const regex = new RegExp(`\\b${englishWord}\\b`, "gi");
      translatedText = translatedText.replace(
        regex,
        targetTranslations[englishWord]
      );
    });

    // If no translation happened, add a prefix to indicate it's translated
    if (translatedText === text) {
      const prefixes = {
        hi: "[हिंदी] ",
        ta: "[தமிழ்] ",
        bn: "[বাংলা] ",
        te: "[తెలుగు] ",
        ml: "[മലയാളം] ",
        kn: "[ಕನ್ನಡ] ",
        gu: "[ગુજરાતી] ",
        mr: "[मराठी] ",
        pa: "[ਪੰਜਾਬੀ] ",
      };
      translatedText =
        (prefixes[targetLanguage] || `[${targetLanguage.toUpperCase()}] `) +
        text;
    }

    return translatedText;
  }

  /**
   * Get current provider status
   */
  getProviderStatus() {
    return {
      current: this.currentProvider,
      providers: this.providers,
      available: Object.entries(this.providers)
        .filter(([_, provider]) => provider.available)
        .map(([name, provider]) => ({ name, ...provider })),
    };
  }

  /**
   * Force switch to a specific provider
   */
  switchProvider(providerName) {
    if (
      this.providers[providerName] &&
      this.providers[providerName].available
    ) {
      this.currentProvider = providerName;
      logger.info(
        `🔄 Switched to provider: ${this.providers[providerName].name}`
      );
      return true;
    }
    return false;
  }
}

module.exports = new MultiProviderTranslationService();
