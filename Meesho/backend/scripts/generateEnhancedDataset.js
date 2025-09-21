const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const winston = require("winston");

// Configure logger
const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message }) => {
      return `${timestamp} [${level.toUpperCase()}]: ${message}`;
    })
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: "logs/dataset_generation.log" }),
  ],
});

class EnhancedDatasetGenerator {
  constructor() {
    this.originalData = null;
    this.enhancedData = {
      products: [],
      reviews: [],
    };
    this.productMap = new Map(); // Track product IDs
    this.reviewTexts = new Set(); // Track unique review texts
    this.stats = {
      originalProducts: 0,
      originalReviews: 0,
      enhancedProducts: 0,
      enhancedReviews: 0,
      duplicatesRemoved: 0,
      newProductsAdded: 0,
      newReviewsGenerated: 0,
    };
  }

  async generateEnhancedDataset(inputFilePath, outputFilePath) {
    try {
      logger.info("🚀 Starting enhanced dataset generation...");

      // Read original data
      await this.loadOriginalData(inputFilePath);

      // Process and enhance products
      await this.processProducts();

      // Generate additional products
      await this.generateAdditionalProducts();

      // Process and enhance reviews
      await this.processReviews();

      // Generate additional reviews for each product
      await this.generateAdditionalReviews();

      // Save enhanced dataset
      await this.saveEnhancedDataset(outputFilePath);

      // Print statistics
      this.printStatistics();

      logger.info("✅ Enhanced dataset generation completed successfully!");
    } catch (error) {
      logger.error("❌ Error during dataset generation:", error);
      throw error;
    }
  }

  async loadOriginalData(filePath) {
    try {
      const fileContent = fs.readFileSync(filePath, "utf8");
      this.originalData = JSON.parse(fileContent);

      this.stats.originalProducts = this.originalData.products?.length || 0;
      this.stats.originalReviews = this.originalData.reviews?.length || 0;

      logger.info(
        `📁 Loaded original data: ${this.stats.originalProducts} products, ${this.stats.originalReviews} reviews`
      );
    } catch (error) {
      throw new Error(`Failed to load original data: ${error.message}`);
    }
  }

  async processProducts() {
    logger.info("📦 Processing and deduplicating products...");

    const seenProducts = new Set();

    for (const product of this.originalData.products || []) {
      const productKey = `${product.name.toLowerCase().trim()}_${
        product.category
      }`;

      if (!seenProducts.has(productKey)) {
        seenProducts.add(productKey);

        // Enhance product data
        const enhancedProduct = {
          ...product,
          id: uuidv4(),
          description: this.enhanceProductDescription(product),
          specifications: this.generateProductSpecifications(product),
          tags: this.generateProductTags(product),
          is_active: true,
          ai_analysis_enabled: true,
        };

        this.enhancedData.products.push(enhancedProduct);
        this.productMap.set(product.product_id, enhancedProduct.id);
        this.stats.enhancedProducts++;
      } else {
        this.stats.duplicatesRemoved++;
      }
    }

    logger.info(
      `📦 Processed ${this.stats.enhancedProducts} unique products, removed ${this.stats.duplicatesRemoved} duplicates`
    );
  }

  async generateAdditionalProducts() {
    logger.info("🆕 Generating additional products...");

    const additionalProducts = [
      // Electronics
      {
        name: "Samsung Galaxy S24 Ultra 5G Smartphone",
        category: "Electronics",
        brand: "Samsung",
        price: 124999,
        price_range: "luxury",
        description:
          "Latest flagship smartphone with advanced camera system, S Pen, and premium build quality",
      },
      {
        name: "Apple MacBook Air M3 13-inch Laptop",
        category: "Electronics",
        brand: "Apple",
        price: 99999,
        price_range: "luxury",
        description:
          "Ultra-thin laptop with M3 chip, 8GB RAM, 256GB SSD, and all-day battery life",
      },
      {
        name: "Sony WH-1000XM5 Wireless Noise Cancelling Headphones",
        category: "Electronics",
        brand: "Sony",
        price: 29990,
        price_range: "premium",
        description:
          "Industry-leading noise cancellation with 30-hour battery life and premium sound quality",
      },

      // Fashion
      {
        name: "Nike Air Max 270 Running Shoes",
        category: "Clothing",
        brand: "Nike",
        price: 12995,
        price_range: "premium",
        description:
          "Comfortable running shoes with Max Air cushioning and breathable upper",
      },
      {
        name: "Levi's 501 Original Fit Jeans",
        category: "Clothing",
        brand: "Levi's",
        price: 3999,
        price_range: "mid-range",
        description:
          "Classic straight-fit jeans made from 100% cotton with timeless style",
      },
      {
        name: "Zara Women's Blazer",
        category: "Clothing",
        brand: "Zara",
        price: 5999,
        price_range: "mid-range",
        description:
          "Elegant blazer perfect for office wear and formal occasions",
      },

      // Home & Kitchen
      {
        name: "Instant Pot Duo 7-in-1 Electric Pressure Cooker",
        category: "Home",
        brand: "Instant Pot",
        price: 8999,
        price_range: "premium",
        description:
          "Versatile kitchen appliance that replaces 7 kitchen tools in one",
      },
      {
        name: "Dyson V15 Detect Cordless Vacuum Cleaner",
        category: "Home",
        brand: "Dyson",
        price: 49990,
        price_range: "luxury",
        description:
          "Advanced cordless vacuum with laser dust detection and powerful suction",
      },
      {
        name: "Philips Air Fryer XXL",
        category: "Home",
        brand: "Philips",
        price: 12999,
        price_range: "premium",
        description:
          "Large capacity air fryer for healthy cooking with minimal oil",
      },

      // Beauty & Personal Care
      {
        name: "L'Oreal Paris Revitalift Anti-Aging Cream",
        category: "Beauty",
        brand: "L'Oreal",
        price: 1299,
        price_range: "mid-range",
        description: "Anti-aging face cream with hyaluronic acid and vitamin C",
      },
      {
        name: "Maybelline New York Fit Me Foundation",
        category: "Beauty",
        brand: "Maybelline",
        price: 599,
        price_range: "budget",
        description:
          "Natural-looking foundation with 18 shades for all skin tones",
      },
      {
        name: "The Ordinary Niacinamide 10% + Zinc 1%",
        category: "Beauty",
        brand: "The Ordinary",
        price: 699,
        price_range: "budget",
        description: "Serum for blemish-prone skin with niacinamide and zinc",
      },

      // Sports & Fitness
      {
        name: "Adidas Ultraboost 22 Running Shoes",
        category: "Sports",
        brand: "Adidas",
        price: 15999,
        price_range: "premium",
        description:
          "High-performance running shoes with responsive Boost midsole",
      },
      {
        name: "Yoga Mat Premium Non-Slip",
        category: "Sports",
        brand: "Gaiam",
        price: 1999,
        price_range: "mid-range",
        description: "Extra thick yoga mat with superior grip and cushioning",
      },
      {
        name: "Resistance Bands Set (5 Bands)",
        category: "Sports",
        brand: "Fit Simplify",
        price: 899,
        price_range: "budget",
        description:
          "Complete resistance band set for home workouts and muscle building",
      },
    ];

    for (const productData of additionalProducts) {
      const enhancedProduct = {
        ...productData,
        id: uuidv4(),
        product_id: uuidv4(),
        description: productData.description,
        specifications: this.generateProductSpecifications(productData),
        tags: this.generateProductTags(productData),
        image_url: this.generateProductImageUrl(productData),
        is_active: true,
        ai_analysis_enabled: true,
      };

      this.enhancedData.products.push(enhancedProduct);
      this.productMap.set(enhancedProduct.product_id, enhancedProduct.id);
      this.stats.newProductsAdded++;
    }

    logger.info(`🆕 Added ${this.stats.newProductsAdded} new products`);
  }

  async processReviews() {
    logger.info("📝 Processing and deduplicating reviews...");

    for (const review of this.originalData.reviews || []) {
      const reviewKey = `${review.text?.toLowerCase().trim()}_${
        review.user_name
      }_${review.product_id}`;

      if (!this.reviewTexts.has(reviewKey)) {
        this.reviewTexts.add(reviewKey);

        // Enhance review data
        const enhancedReview = {
          ...review,
          id: uuidv4(),
          text: this.enhanceReviewText(review.text),
          title: this.generateReviewTitle(review),
          language: this.detectLanguage(review.text),
          verified_purchase: Math.random() > 0.3, // 70% verified purchases
          helpful_votes: Math.floor(Math.random() * 20),
          total_votes: Math.floor(Math.random() * 30) + 5,
          images: this.generateReviewImages(),
          review_date: this.generateRandomDate(),
          purchase_date: this.generateRandomDate(30), // Within last 30 days
        };

        this.enhancedData.reviews.push(enhancedReview);
        this.stats.enhancedReviews++;
      } else {
        this.stats.duplicatesRemoved++;
      }
    }

    logger.info(
      `📝 Processed ${this.stats.enhancedReviews} unique reviews, removed ${this.stats.duplicatesRemoved} duplicates`
    );
  }

  async generateAdditionalReviews() {
    logger.info("📝 Generating additional reviews for each product...");

    const reviewTemplates = {
      positive: [
        "Excellent product! Highly recommend to everyone.",
        "Great quality and fast delivery. Will definitely buy again.",
        "Amazing value for money. Exceeded my expectations.",
        "Perfect product! Exactly as described. Very satisfied.",
        "Outstanding quality and customer service. 5 stars!",
        "Love this product! Great build quality and design.",
        "Fantastic purchase! Fast shipping and excellent packaging.",
        "Very happy with this product. Great quality and price.",
        "Excellent product! Would definitely recommend to others.",
        "Great product with amazing features. Very satisfied!",
      ],
      neutral: [
        "Good product overall. Met my basic expectations.",
        "Decent quality for the price. Nothing extraordinary.",
        "Product is okay. Does what it's supposed to do.",
        "Average product. Not bad but not exceptional either.",
        "Fair quality. Could be better but acceptable.",
        "Product works as expected. No major issues.",
        "Satisfactory purchase. Gets the job done.",
        "Decent product. Good value for the price.",
        "Okay product. Nothing to complain about.",
        "Average quality. Meets basic requirements.",
      ],
      negative: [
        "Disappointed with the quality. Not as described.",
        "Poor build quality. Broke after just a few uses.",
        "Not worth the money. Very cheaply made.",
        "Terrible product. Waste of money.",
        "Very disappointed. Product doesn't work properly.",
        "Poor quality control. Defective item received.",
        "Not satisfied with this purchase. Overpriced.",
        "Cheap materials. Won't last long.",
        "Disappointing quality. Expected much better.",
        "Not recommended. Poor value for money.",
      ],
    };

    const userNames = [
      "Priya Sharma",
      "Rajesh Kumar",
      "Anita Patel",
      "Suresh Singh",
      "Meera Gupta",
      "Vikram Joshi",
      "Kavita Reddy",
      "Amit Shah",
      "Sunita Agarwal",
      "Ravi Verma",
      "Deepika Nair",
      "Arjun Malhotra",
      "Shruti Iyer",
      "Kiran Desai",
      "Rohit Jain",
      "Pooja Mehta",
      "Sandeep Rao",
      "Neha Choudhary",
      "Vishal Agarwal",
      "Ritu Singh",
      "Manoj Tiwari",
      "Sneha Kapoor",
      "Ankit Bansal",
      "Priyanka Sharma",
      "Rakesh Kumar",
      "Swati Gupta",
      "Nikhil Patel",
      "Kiran Singh",
      "Rohit Verma",
      "Anjali Joshi",
    ];

    for (const product of this.enhancedData.products) {
      // Generate 15-25 reviews per product
      const reviewCount = Math.floor(Math.random() * 11) + 15;

      for (let i = 0; i < reviewCount; i++) {
        const sentiment = this.getWeightedSentiment();
        const template =
          reviewTemplates[sentiment][
            Math.floor(Math.random() * reviewTemplates[sentiment].length)
          ];

        const review = {
          id: uuidv4(),
          product_id: product.product_id,
          user_name: userNames[Math.floor(Math.random() * userNames.length)],
          rating: this.getRatingForSentiment(sentiment),
          title: this.generateReviewTitle({
            rating: this.getRatingForSentiment(sentiment),
          }),
          text: this.enhanceReviewText(template),
          language: Math.random() > 0.7 ? this.getRandomIndianLanguage() : "en",
          verified_purchase: Math.random() > 0.2, // 80% verified purchases
          helpful_votes: Math.floor(Math.random() * 25),
          total_votes: Math.floor(Math.random() * 35) + 5,
          images: this.generateReviewImages(),
          review_date: this.generateRandomDate(),
          purchase_date: this.generateRandomDate(30),
        };

        this.enhancedData.reviews.push(review);
        this.stats.newReviewsGenerated++;
      }
    }

    logger.info(
      `📝 Generated ${this.stats.newReviewsGenerated} additional reviews`
    );
  }

  enhanceProductDescription(product) {
    const baseDescription = product.description || "High-quality product";
    const enhancements = [
      "Made with premium materials for durability and longevity.",
      "Features innovative design and cutting-edge technology.",
      "Perfect for everyday use with excellent performance.",
      "Designed for comfort and convenience in mind.",
      "Offers great value for money with superior quality.",
    ];

    return `${baseDescription} ${
      enhancements[Math.floor(Math.random() * enhancements.length)]
    }`;
  }

  generateProductSpecifications(product) {
    const specs = {
      material: this.getRandomMaterial(product.category),
      color: this.getRandomColor(),
      size: this.getRandomSize(product.category),
      weight: `${Math.floor(Math.random() * 2000) + 100}g`,
      warranty: `${Math.floor(Math.random() * 3) + 1} year warranty`,
    };

    if (product.category === "Electronics") {
      specs.battery = `${Math.floor(Math.random() * 24) + 8} hours`;
      specs.connectivity = ["WiFi", "Bluetooth", "USB-C"];
    }

    return specs;
  }

  generateProductTags(product) {
    const categoryTags = {
      Electronics: ["smart", "wireless", "portable", "rechargeable"],
      Clothing: ["comfortable", "stylish", "durable", "breathable"],
      Home: ["easy-to-use", "compact", "efficient", "modern"],
      Beauty: ["natural", "gentle", "long-lasting", "hypoallergenic"],
      Sports: ["lightweight", "flexible", "non-slip", "sweat-resistant"],
    };

    const baseTags = categoryTags[product.category] || [
      "quality",
      "reliable",
      "affordable",
    ];
    return baseTags.slice(0, Math.floor(Math.random() * 3) + 2);
  }

  generateProductImageUrl(product) {
    const categories = {
      Electronics: "electronics",
      Clothing: "fashion",
      Home: "home",
      Beauty: "beauty",
      Sports: "sports",
    };

    const category = categories[product.category] || "general";
    return `https://example.com/images/${category}/${product.name
      .toLowerCase()
      .replace(/\s+/g, "-")}.jpg`;
  }

  enhanceReviewText(text) {
    if (!text || text.length < 3) {
      const shortReviews = [
        "Good",
        "Nice",
        "Ok",
        "Great",
        "Bad",
        "Poor",
        "Fine",
      ];
      return shortReviews[Math.floor(Math.random() * shortReviews.length)];
    }

    // Add some variety to existing reviews
    const enhancements = [
      " Really satisfied with this purchase.",
      " Great product overall.",
      " Would recommend to others.",
      " Good value for money.",
      " Happy with the quality.",
    ];

    if (Math.random() > 0.7) {
      return (
        text + enhancements[Math.floor(Math.random() * enhancements.length)]
      );
    }

    return text;
  }

  generateReviewTitle(review) {
    const titles = {
      5: [
        "Excellent product!",
        "Highly recommended!",
        "Perfect purchase!",
        "Outstanding quality!",
      ],
      4: [
        "Good product",
        "Satisfied with purchase",
        "Nice quality",
        "Worth buying",
      ],
      3: ["Average product", "Okay quality", "Decent purchase", "Fair value"],
      2: [
        "Not great",
        "Could be better",
        "Disappointing",
        "Below expectations",
      ],
      1: [
        "Terrible product",
        "Waste of money",
        "Very poor quality",
        "Not recommended",
      ],
    };

    const rating = review.rating || 5;
    const titleList = titles[rating] || titles[5];
    return titleList[Math.floor(Math.random() * titleList.length)];
  }

  detectLanguage(text) {
    if (!text) return "en";

    // Simple language detection based on common words
    const hindiWords = [
      "है",
      "में",
      "का",
      "की",
      "से",
      "पर",
      "को",
      "ने",
      "तो",
      "भी",
    ];
    const hasHindi = hindiWords.some((word) => text.includes(word));

    if (hasHindi) return "hi";
    return "en";
  }

  generateReviewImages() {
    const hasImages = Math.random() > 0.8; // 20% chance of having images
    if (!hasImages) return [];

    const imageCount = Math.floor(Math.random() * 3) + 1;
    return Array.from(
      { length: imageCount },
      (_, i) =>
        `https://example.com/review-images/review-${uuidv4()}-${i + 1}.jpg`
    );
  }

  generateRandomDate(daysBack = 365) {
    const now = new Date();
    const pastDate = new Date(
      now.getTime() - Math.random() * daysBack * 24 * 60 * 60 * 1000
    );
    return pastDate.toISOString();
  }

  getWeightedSentiment() {
    // 60% positive, 25% neutral, 15% negative
    const rand = Math.random();
    if (rand < 0.6) return "positive";
    if (rand < 0.85) return "neutral";
    return "negative";
  }

  getRatingForSentiment(sentiment) {
    const ratings = {
      positive: [4, 4, 5, 5, 5],
      neutral: [3, 3, 3, 4, 4],
      negative: [1, 1, 2, 2, 3],
    };

    const ratingList = ratings[sentiment];
    return ratingList[Math.floor(Math.random() * ratingList.length)];
  }

  getRandomIndianLanguage() {
    const languages = ["hi", "bn", "ta", "te", "ml", "kn", "gu", "mr", "pa"];
    return languages[Math.floor(Math.random() * languages.length)];
  }

  getRandomMaterial(category) {
    const materials = {
      Electronics: ["Plastic", "Metal", "Glass", "Aluminum", "Carbon Fiber"],
      Clothing: ["Cotton", "Polyester", "Wool", "Silk", "Linen"],
      Home: ["Stainless Steel", "Ceramic", "Wood", "Plastic", "Glass"],
      Beauty: ["Natural", "Organic", "Synthetic", "Mineral", "Plant-based"],
      Sports: ["Rubber", "Foam", "Mesh", "Synthetic", "Natural"],
    };

    const categoryMaterials = materials[category] || ["Mixed Materials"];
    return categoryMaterials[
      Math.floor(Math.random() * categoryMaterials.length)
    ];
  }

  getRandomColor() {
    const colors = [
      "Black",
      "White",
      "Red",
      "Blue",
      "Green",
      "Yellow",
      "Pink",
      "Purple",
      "Orange",
      "Gray",
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  getRandomSize(category) {
    const sizes = {
      Clothing: ["S", "M", "L", "XL", "XXL"],
      Electronics: ["Compact", "Standard", "Large", "Extra Large"],
      Home: ["Small", "Medium", "Large", "Extra Large"],
      Beauty: ["30ml", "50ml", "100ml", "200ml"],
      Sports: ["One Size", "S/M", "L/XL", "Adjustable"],
    };

    const categorySizes = sizes[category] || ["Standard"];
    return categorySizes[Math.floor(Math.random() * categorySizes.length)];
  }

  async saveEnhancedDataset(outputPath) {
    try {
      const outputData = {
        products: this.enhancedData.products,
        reviews: this.enhancedData.reviews,
        metadata: {
          generated_at: new Date().toISOString(),
          total_products: this.enhancedData.products.length,
          total_reviews: this.enhancedData.reviews.length,
          original_products: this.stats.originalProducts,
          original_reviews: this.stats.originalReviews,
          duplicates_removed: this.stats.duplicatesRemoved,
          new_products_added: this.stats.newProductsAdded,
          new_reviews_generated: this.stats.newReviewsGenerated,
        },
      };

      fs.writeFileSync(outputPath, JSON.stringify(outputData, null, 2));
      logger.info(`💾 Enhanced dataset saved to: ${outputPath}`);
    } catch (error) {
      throw new Error(`Failed to save enhanced dataset: ${error.message}`);
    }
  }

  printStatistics() {
    logger.info("\n📊 DATASET GENERATION STATISTICS");
    logger.info("=================================");
    logger.info(`Original products: ${this.stats.originalProducts}`);
    logger.info(`Original reviews: ${this.stats.originalReviews}`);
    logger.info(`Enhanced products: ${this.enhancedData.products.length}`);
    logger.info(`Enhanced reviews: ${this.enhancedData.reviews.length}`);
    logger.info(`Duplicates removed: ${this.stats.duplicatesRemoved}`);
    logger.info(`New products added: ${this.stats.newProductsAdded}`);
    logger.info(`New reviews generated: ${this.stats.newReviewsGenerated}`);
    logger.info(
      `Total enhancement: ${(
        (this.enhancedData.products.length / this.stats.originalProducts - 1) *
        100
      ).toFixed(1)}% products, ${(
        (this.enhancedData.reviews.length / this.stats.originalReviews - 1) *
        100
      ).toFixed(1)}% reviews`
    );
  }
}

// Main execution function
async function main() {
  const generator = new EnhancedDatasetGenerator();

  try {
    const inputPath = path.join(__dirname, "../../../../reviews.json");
    const outputPath = path.join(
      __dirname,
      "../../../../enhanced_reviews_dataset.json"
    );

    // Check if input file exists
    if (!fs.existsSync(inputPath)) {
      throw new Error(`Input file not found at: ${inputPath}`);
    }

    logger.info(`📁 Input file: ${inputPath}`);
    logger.info(`📁 Output file: ${outputPath}`);

    // Generate enhanced dataset
    await generator.generateEnhancedDataset(inputPath, outputPath);
  } catch (error) {
    logger.error("❌ Dataset generation failed:", error);
    process.exit(1);
  }
}

// Run the generator if this script is executed directly
if (require.main === module) {
  main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
}

module.exports = EnhancedDatasetGenerator;
