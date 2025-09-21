const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const winston = require("winston");
const { Product, Review, sequelize } = require("../models");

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
    new winston.transports.File({ filename: "logs/synthetic_data.log" }),
  ],
});

class SyntheticDataGenerator {
  constructor() {
    this.products = [];
    this.reviews = [];
    this.stats = {
      productsCreated: 0,
      reviewsCreated: 0,
      errors: [],
    };
  }

  async generateAndImportSyntheticData() {
    try {
      logger.info("🚀 Starting synthetic data generation and import...");

      // Connect to database
      await sequelize.authenticate();
      logger.info("✅ Database connection established");

      // Generate products
      await this.generateProducts();

      // Generate reviews for each product
      await this.generateReviews();

      // Import products to database
      await this.importProducts();

      // Import reviews to database
      await this.importReviews();

      // Print statistics
      this.printStatistics();

      logger.info(
        "✅ Synthetic data generation and import completed successfully!"
      );
    } catch (error) {
      logger.error("❌ Error during synthetic data generation:", error);
      throw error;
    } finally {
      await sequelize.close();
      logger.info("🔌 Database connection closed");
    }
  }

  async generateProducts() {
    logger.info("📦 Generating synthetic products...");

    const productTemplates = [
      // Electronics
      {
        name: "iPhone 15 Pro Max 256GB",
        category: "Electronics",
        brand: "Apple",
        price: 134900,
        price_range: "luxury",
        description:
          "Latest iPhone with titanium design, A17 Pro chip, and advanced camera system with 5x optical zoom",
        specifications: {
          storage: "256GB",
          color: "Natural Titanium",
          display: "6.7-inch Super Retina XDR",
          camera: "48MP Main, 12MP Ultra Wide, 12MP Telephoto",
          battery: "Up to 29 hours video playback",
          connectivity: ["5G", "WiFi 6E", "Bluetooth 5.3", "USB-C"],
          warranty: "1 year",
        },
        tags: ["smartphone", "premium", "camera", "5G", "titanium"],
      },
      {
        name: "Samsung Galaxy S24 Ultra 512GB",
        category: "Electronics",
        brand: "Samsung",
        price: 124999,
        price_range: "luxury",
        description:
          "Flagship Android smartphone with S Pen, 200MP camera, and AI-powered features",
        specifications: {
          storage: "512GB",
          color: "Titanium Black",
          display: "6.8-inch Dynamic AMOLED 2X",
          camera: "200MP Main, 50MP Periscope, 10MP Telephoto, 12MP Ultra Wide",
          battery: "5000mAh with 45W fast charging",
          connectivity: ["5G", "WiFi 7", "Bluetooth 5.3", "USB-C"],
          warranty: "1 year",
        },
        tags: ["smartphone", "android", "s-pen", "camera", "5G"],
      },
      {
        name: "MacBook Air M3 13-inch",
        category: "Electronics",
        brand: "Apple",
        price: 99999,
        price_range: "luxury",
        description:
          "Ultra-thin laptop with M3 chip, 8GB RAM, 256GB SSD, and all-day battery life",
        specifications: {
          processor: "Apple M3 chip",
          memory: "8GB unified memory",
          storage: "256GB SSD",
          display: "13.6-inch Liquid Retina",
          battery: "Up to 18 hours",
          connectivity: ["Thunderbolt 4", "WiFi 6E", "Bluetooth 5.3"],
          warranty: "1 year",
        },
        tags: ["laptop", "macbook", "m3", "portable", "premium"],
      },

      // Fashion
      {
        name: "Nike Air Jordan 1 Retro High",
        category: "Clothing",
        brand: "Nike",
        price: 12995,
        price_range: "premium",
        description:
          "Classic basketball sneaker with premium leather construction and iconic design",
        specifications: {
          material: "Premium Leather",
          color: "Bred (Black/Red)",
          size: "US 7-12",
          style: "High-top",
          sole: "Rubber outsole with Air-Sole unit",
          warranty: "90 days",
        },
        tags: ["sneakers", "basketball", "retro", "leather", "classic"],
      },
      {
        name: "Levi's 501 Original Fit Jeans",
        category: "Clothing",
        brand: "Levi's",
        price: 3999,
        price_range: "mid-range",
        description:
          "Classic straight-fit jeans made from 100% cotton with timeless style",
        specifications: {
          material: "100% Cotton",
          color: "Dark Blue",
          size: "28-40 waist",
          fit: "Original Straight",
          wash: "Dark Stone",
          warranty: "1 year",
        },
        tags: ["jeans", "denim", "classic", "cotton", "straight-fit"],
      },
      {
        name: "Zara Women's Blazer",
        category: "Clothing",
        brand: "Zara",
        price: 5999,
        price_range: "mid-range",
        description:
          "Elegant blazer perfect for office wear and formal occasions",
        specifications: {
          material: "Polyester blend",
          color: "Navy Blue",
          size: "XS-XL",
          style: "Single-breasted",
          lining: "Polyester lining",
          warranty: "30 days",
        },
        tags: ["blazer", "formal", "office", "elegant", "professional"],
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
        specifications: {
          capacity: "6 Quart",
          material: "Stainless Steel",
          color: "Silver",
          functions: [
            "Pressure Cook",
            "Slow Cook",
            "Rice Cook",
            "Sauté",
            "Steam",
            "Warm",
            "Yogurt",
          ],
          power: "1000W",
          warranty: "1 year",
        },
        tags: [
          "pressure-cooker",
          "kitchen",
          "multi-function",
          "stainless-steel",
          "cooking",
        ],
      },
      {
        name: "Dyson V15 Detect Cordless Vacuum",
        category: "Home",
        brand: "Dyson",
        price: 49990,
        price_range: "luxury",
        description:
          "Advanced cordless vacuum with laser dust detection and powerful suction",
        specifications: {
          suction: "230 AW",
          runtime: "Up to 60 minutes",
          bin_capacity: "0.77L",
          weight: "3.0kg",
          filtration: "HEPA filtration",
          warranty: "2 years",
        },
        tags: ["vacuum", "cordless", "dyson", "hepa", "powerful"],
      },

      // Beauty & Personal Care
      {
        name: "L'Oreal Paris Revitalift Anti-Aging Cream",
        category: "Beauty",
        brand: "L'Oreal",
        price: 1299,
        price_range: "mid-range",
        description:
          "Anti-aging face cream with hyaluronic acid and vitamin C for youthful skin",
        specifications: {
          volume: "50ml",
          skin_type: "All skin types",
          key_ingredients: ["Hyaluronic Acid", "Vitamin C", "Pro-Retinol"],
          spf: "SPF 25",
          age_range: "25+",
          warranty: "Not applicable",
        },
        tags: [
          "anti-aging",
          "moisturizer",
          "vitamin-c",
          "hyaluronic-acid",
          "skincare",
        ],
      },
      {
        name: "Maybelline New York Fit Me Foundation",
        category: "Beauty",
        brand: "Maybelline",
        price: 599,
        price_range: "budget",
        description:
          "Natural-looking foundation with 18 shades for all skin tones",
        specifications: {
          volume: "30ml",
          finish: "Matte",
          coverage: "Medium",
          shades: "18 shades available",
          skin_type: "Normal to oily",
          warranty: "Not applicable",
        },
        tags: ["foundation", "makeup", "matte", "natural", "affordable"],
      },
    ];

    for (const template of productTemplates) {
      const product = {
        id: uuidv4(),
        name: template.name,
        description: template.description,
        category: this.mapCategory(template.category),
        brand: template.brand,
        price: template.price,
        price_range: template.price_range,
        image_urls: [this.generateProductImageUrl(template)],
        specifications: template.specifications,
        tags: template.tags,
        is_active: true,
        ai_analysis_enabled: true,
        average_rating: 0,
        total_reviews: 0,
      };

      this.products.push(product);
    }

    logger.info(`📦 Generated ${this.products.length} products`);
  }

  async generateReviews() {
    logger.info("📝 Generating synthetic reviews...");

    const reviewTemplates = {
      positive: [
        "Excellent product! Highly recommend to everyone. Great quality and fast delivery.",
        "Amazing value for money. Exceeded my expectations completely. Will definitely buy again.",
        "Perfect product! Exactly as described. Very satisfied with the purchase.",
        "Outstanding quality and customer service. 5 stars! Love this product.",
        "Fantastic purchase! Fast shipping and excellent packaging. Great build quality.",
        "Very happy with this product. Great quality and price. Would recommend to others.",
        "Excellent product! Great features and performance. Very satisfied!",
        "Love this product! Great design and functionality. Exceeded expectations.",
        "Amazing product! High quality materials and construction. Worth every penny.",
        "Perfect! Exactly what I was looking for. Great value for money.",
        "Outstanding product! Great quality and fast delivery. Highly recommended.",
        "Excellent purchase! Great product with amazing features. Very satisfied!",
        "Fantastic quality! Great value for money. Would definitely buy again.",
        "Love it! Great product with excellent performance. Highly recommend.",
        "Amazing! Great quality and design. Exceeded my expectations completely.",
      ],
      neutral: [
        "Good product overall. Met my basic expectations. Nothing extraordinary.",
        "Decent quality for the price. Does what it's supposed to do.",
        "Product is okay. Not bad but not exceptional either. Fair value.",
        "Average product. Meets basic requirements. Could be better but acceptable.",
        "Satisfactory purchase. Gets the job done. Nothing to complain about.",
        "Decent product. Good value for the price. Works as expected.",
        "Okay product. Nothing special but does its job. Fair quality.",
        "Average quality. Meets basic needs. Not bad for the price.",
        "Good enough product. Does what it needs to do. Fair value.",
        "Decent purchase. Gets the job done. Nothing extraordinary but acceptable.",
        "Okay quality. Meets expectations. Fair value for money.",
        "Average product. Does its job. Nothing to complain about.",
        "Good product. Meets basic requirements. Fair quality.",
        "Decent value. Works as expected. Nothing special but acceptable.",
        "Okay purchase. Gets the job done. Fair quality for the price.",
      ],
      negative: [
        "Disappointed with the quality. Not as described. Poor value for money.",
        "Terrible product. Waste of money. Very poor quality and construction.",
        "Not satisfied with this purchase. Overpriced and low quality.",
        "Very disappointed. Product doesn't work properly. Poor quality control.",
        "Not recommended. Poor value for money. Cheap materials and construction.",
        "Disappointing quality. Expected much better. Not worth the price.",
        "Poor product. Broke after just a few uses. Very cheaply made.",
        "Not worth the money. Very poor quality. Would not recommend.",
        "Terrible experience. Product is defective. Poor customer service.",
        "Very poor quality. Not as advertised. Waste of money.",
        "Disappointed. Product doesn't meet expectations. Poor quality.",
        "Not satisfied. Overpriced for what you get. Poor quality.",
        "Terrible quality. Broke quickly. Not recommended at all.",
        "Very disappointed. Poor quality control. Not worth buying.",
        "Not good. Poor quality and construction. Waste of money.",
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
      "Suresh Kumar",
      "Kavita Singh",
      "Amit Kumar",
      "Sunita Sharma",
      "Ravi Patel",
      "Deepika Gupta",
      "Arjun Singh",
      "Shruti Kumar",
      "Kiran Patel",
      "Rohit Sharma",
    ];

    for (const product of this.products) {
      // Generate 30-40 reviews per product
      const reviewCount = Math.floor(Math.random() * 11) + 30; // 30-40 reviews

      for (let i = 0; i < reviewCount; i++) {
        const sentiment = this.getWeightedSentiment();
        const template =
          reviewTemplates[sentiment][
            Math.floor(Math.random() * reviewTemplates[sentiment].length)
          ];
        const rating = this.getRatingForSentiment(sentiment);

        const review = {
          id: uuidv4(),
          product_id: product.id,
          user_name: userNames[Math.floor(Math.random() * userNames.length)],
          rating: rating,
          title: this.generateReviewTitle(rating),
          text: template,
          language: Math.random() > 0.8 ? this.getRandomIndianLanguage() : "en",
          verified_purchase: Math.random() > 0.2, // 80% verified purchases
          helpful_votes: Math.floor(Math.random() * 30),
          total_votes: Math.floor(Math.random() * 40) + 5,
          images: this.generateReviewImages(),
          review_date: this.generateRandomDate(),
          purchase_date: this.generateRandomDate(30),
          source: "synthetic",
          moderation_status: "approved",
          is_spam: false,
          is_inappropriate: false,
          metadata: {
            generated: true,
            sentiment: sentiment,
            language:
              Math.random() > 0.8 ? this.getRandomIndianLanguage() : "en",
          },
        };

        this.reviews.push(review);
      }
    }

    logger.info(`📝 Generated ${this.reviews.length} reviews`);
  }

  async importProducts() {
    logger.info("📦 Importing products to database...");

    for (const productData of this.products) {
      try {
        await Product.create(productData);
        this.stats.productsCreated++;
        logger.debug(`📦 Created product: ${productData.name}`);
      } catch (error) {
        logger.error(`❌ Error creating product ${productData.name}:`, error);
        this.stats.errors.push({
          type: "product",
          name: productData.name,
          error: error.message,
        });
      }
    }

    logger.info(`📦 Imported ${this.stats.productsCreated} products`);
  }

  async importReviews() {
    logger.info("📝 Importing reviews to database...");

    for (const reviewData of this.reviews) {
      try {
        await Review.create(reviewData);
        this.stats.reviewsCreated++;
        logger.debug(`📝 Created review for product: ${reviewData.product_id}`);
      } catch (error) {
        logger.error(`❌ Error creating review:`, error);
        this.stats.errors.push({
          type: "review",
          product_id: reviewData.product_id,
          error: error.message,
        });
      }
    }

    logger.info(`📝 Imported ${this.stats.reviewsCreated} reviews`);
  }

  mapCategory(category) {
    const categoryMap = {
      Electronics: "electronics",
      Clothing: "fashion",
      Home: "home",
      Beauty: "beauty",
      Sports: "sports",
    };
    return categoryMap[category] || "other";
  }

  generateProductImageUrl(product) {
    const category = product.category.toLowerCase();
    const productName = product.name.toLowerCase().replace(/\s+/g, "-");
    return `https://example.com/images/${category}/${productName}.jpg`;
  }

  generateReviewTitle(rating) {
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

    const titleList = titles[rating] || titles[5];
    return titleList[Math.floor(Math.random() * titleList.length)];
  }

  generateReviewImages() {
    const hasImages = Math.random() > 0.85; // 15% chance of having images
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

  printStatistics() {
    logger.info("\n📊 SYNTHETIC DATA GENERATION STATISTICS");
    logger.info("=======================================");
    logger.info(`Products created: ${this.stats.productsCreated}`);
    logger.info(`Reviews created: ${this.stats.reviewsCreated}`);
    logger.info(
      `Average reviews per product: ${(
        this.stats.reviewsCreated / this.stats.productsCreated
      ).toFixed(1)}`
    );
    logger.info(`Errors encountered: ${this.stats.errors.length}`);

    if (this.stats.errors.length > 0) {
      logger.warn("\n⚠️  ERRORS ENCOUNTERED:");
      this.stats.errors.forEach((error, index) => {
        logger.warn(`${index + 1}. ${error.type}: ${error.error}`);
      });
    }
  }
}

// Main execution function
async function main() {
  const generator = new SyntheticDataGenerator();

  try {
    await generator.generateAndImportSyntheticData();
  } catch (error) {
    logger.error("❌ Synthetic data generation failed:", error);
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

module.exports = SyntheticDataGenerator;
