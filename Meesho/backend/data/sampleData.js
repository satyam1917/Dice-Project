const { v4: uuidv4 } = require('uuid');

/**
 * Comprehensive Sample Data for Meesho Smart Review Summary POC
 * 
 * This data showcases the AI system's capabilities across:
 * - Multiple product categories
 * - Diverse sentiment patterns  
 * - Complex theme extraction scenarios
 * - Quality assessment challenges
 * - Business intelligence opportunities
 */

// Sample Products with detailed specifications
const sampleProducts = [
  {
    id: uuidv4(),
    name: "Premium Cotton Kurta Set for Women",
    description: "Elegant handcrafted cotton kurta with intricate embroidery work. Perfect for festive occasions and daily wear. Made from 100% pure cotton with comfortable loose fit.",
    category: "fashion",
    subcategory: "women_ethnic",
    brand: "Meesho Premium",
    price: 899.00,
    currency: "INR",
    price_range: "mid-range",
    image_urls: [
      "https://images.meesho.com/kurta1.jpg",
      "https://images.meesho.com/kurta2.jpg"
    ],
    specifications: {
      material: "100% Cotton",
      sleeve_type: "3/4 Sleeve",
      pattern: "Embroidered",
      fit: "Regular",
      wash_care: "Hand wash recommended"
    },
    seller_name: "StyleCraft Boutique",
    tags: ["ethnic", "cotton", "handcrafted", "festive", "comfortable"],
    metadata: {
      launch_date: "2024-01-15",
      season: "all-season"
    }
  },
  {
    id: uuidv4(),
    name: "Wireless Bluetooth Earbuds Pro",
    description: "Advanced noise-canceling wireless earbuds with premium sound quality. 8-hour battery life with charging case. IPX7 water resistance for sports and workouts.",
    category: "electronics",
    subcategory: "audio",
    brand: "AudioTech",
    price: 2499.00,
    currency: "INR",
    price_range: "mid-range",
    image_urls: [
      "https://images.meesho.com/earbuds1.jpg",
      "https://images.meesho.com/earbuds2.jpg"
    ],
    specifications: {
      battery_life: "8 hours + 32 hours with case",
      water_resistance: "IPX7",
      connectivity: "Bluetooth 5.0",
      noise_cancellation: "Active ANC",
      weight: "45g"
    },
    seller_name: "TechZone Electronics",
    tags: ["wireless", "bluetooth", "noise-canceling", "sports", "premium"],
    metadata: {
      launch_date: "2024-02-01",
      warranty: "1 year"
    }
  },
  {
    id: uuidv4(),
    name: "Organic Face Serum with Vitamin C",
    description: "Revolutionary anti-aging face serum infused with 20% Vitamin C, Hyaluronic Acid, and natural botanicals. Clinically proven to reduce wrinkles and brighten skin tone.",
    category: "beauty",
    subcategory: "skincare",
    brand: "GlowNaturals",
    price: 1299.00,
    currency: "INR",
    price_range: "mid-range",
    image_urls: [
      "https://images.meesho.com/serum1.jpg",
      "https://images.meesho.com/serum2.jpg"
    ],
    specifications: {
      volume: "30ml",
      key_ingredients: "Vitamin C 20%, Hyaluronic Acid, Niacinamide",
      skin_type: "All skin types",
      shelf_life: "24 months",
      paraben_free: true
    },
    seller_name: "Pure Beauty Co",
    tags: ["organic", "vitamin-c", "anti-aging", "hyaluronic-acid", "natural"],
    metadata: {
      launch_date: "2024-01-20",
      certifications: ["Organic", "Cruelty-Free"]
    }
  },
  {
    id: uuidv4(),
    name: "Smart Fitness Tracker Watch",
    description: "Advanced health monitoring smartwatch with heart rate tracking, sleep analysis, and 50+ sport modes. 7-day battery life with GPS and smartphone connectivity.",
    category: "electronics",
    subcategory: "wearables",
    brand: "FitPro",
    price: 4999.00,
    currency: "INR",
    price_range: "premium",
    image_urls: [
      "https://images.meesho.com/watch1.jpg",
      "https://images.meesho.com/watch2.jpg"
    ],
    specifications: {
      display: "1.4 inch AMOLED",
      battery_life: "7 days",
      water_resistance: "5ATM",
      sensors: "Heart Rate, SpO2, Accelerometer, Gyroscope",
      connectivity: "Bluetooth, GPS, WiFi"
    },
    seller_name: "Smart Devices Hub",
    tags: ["smartwatch", "fitness", "health", "gps", "waterproof"],
    metadata: {
      launch_date: "2024-01-10",
      compatibility: "Android & iOS"
    }
  },
  {
    id: uuidv4(),
    name: "Handwoven Jute Shopping Bags Set",
    description: "Eco-friendly set of 3 handwoven jute bags in different sizes. Perfect for grocery shopping, beach trips, and daily use. Sustainable and durable alternative to plastic bags.",
    category: "home",
    subcategory: "storage",
    brand: "EcoLiving",
    price: 449.00,
    currency: "INR",
    price_range: "budget",
    image_urls: [
      "https://images.meesho.com/bags1.jpg",
      "https://images.meesho.com/bags2.jpg"
    ],
    specifications: {
      material: "100% Natural Jute",
      sizes: "Large (40x35cm), Medium (35x30cm), Small (30x25cm)",
      handle_type: "Cotton rope handles",
      weight_capacity: "15kg each",
      eco_friendly: true
    },
    seller_name: "Green Earth Products",
    tags: ["eco-friendly", "jute", "handwoven", "reusable", "sustainable"],
    metadata: {
      launch_date: "2024-02-05",
      fair_trade: true
    }
  }
];

// Comprehensive Review Data with Diverse Patterns
const sampleReviews = [
  // Reviews for Premium Cotton Kurta Set - Mixed sentiment with quality themes
  {
    id: uuidv4(),
    user_name: "Priya Sharma",
    rating: 5,
    title: "Absolutely beautiful kurta!",
    text: "I'm completely in love with this kurta set! The cotton quality is exceptional - soft, breathable, and the embroidery work is just stunning. The fit is perfect, not too tight or loose. The color is exactly as shown in pictures. I've worn it to two weddings already and received so many compliments. The fabric feels premium and the stitching is neat and durable. Definitely worth the price and I'm planning to order in more colors!",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-01-25'),
    purchase_date: new Date('2024-01-20'),
    helpful_votes: 15,
    total_votes: 18,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Anjali Desai", 
    rating: 4,
    title: "Good quality but sizing issue",
    text: "The kurta is beautiful and the material feels good quality cotton. The embroidery is delicate and well done. However, I ordered size M but it fits more like size L. It's quite loose around the waist area. The color is lovely though - exactly what I expected. The delivery was quick and packaging was nice. Overall happy with the purchase but would suggest ordering one size smaller than usual.",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-01-28'),
    purchase_date: new Date('2024-01-22'),
    helpful_votes: 8,
    total_votes: 10,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Meena Patel",
    rating: 2,
    title: "Disappointed with quality",
    text: "I was expecting better quality for this price. The cotton feels thin and cheap, not what I expected from 'premium' cotton. The embroidery started coming loose after just one wash. The color also faded slightly. The fit is okay but the overall quality doesn't justify the cost. The customer service was helpful when I complained but couldn't offer much solution. Would not recommend this particular product.",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-01'),
    purchase_date: new Date('2024-01-18'),
    helpful_votes: 5,
    total_votes: 12,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Kavya Reddy",
    rating: 5,
    title: "Perfect for festive occasions!",
    text: "Ordered this for Diwali celebrations and it was perfect! The kurta is comfortable for long wear, the fabric breathes well even in warm weather. The embroidery adds elegant touch without being too heavy. I'm 5'4\" and medium size fits perfectly. The length is just right. Very happy with this purchase and the fast delivery. Will definitely buy more ethnic wear from this seller.",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-03'),
    purchase_date: new Date('2024-01-30'),
    helpful_votes: 12,
    total_votes: 14,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Sunita Gupta",
    rating: 3,
    title: "Average quality, good design",
    text: "The design is really pretty and looks exactly like the pictures. The embroidery pattern is nice and the colors are vibrant. However, the fabric quality is just average - not bad but not exceptional either. It's comfortable to wear but I've had better cotton kurtas at this price range. The stitching is decent. It's an okay purchase, not great but not terrible either.",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-05'),
    purchase_date: new Date('2024-02-01'),
    helpful_votes: 3,
    total_votes: 8,
    images: []
  },

  // Reviews for Wireless Bluetooth Earbuds - Tech product with performance themes
  {
    id: uuidv4(),
    user_name: "Rahul Kumar",
    rating: 5,
    title: "Excellent sound quality and battery life!",
    text: "These earbuds are absolutely fantastic! The sound quality is crystal clear with deep bass and crisp highs. The noise cancellation works incredibly well - I can't hear outside noise even in busy traffic. Battery life is impressive, easily lasts 6-8 hours of continuous music. The case charges quickly and the earbuds fit securely in ears. Great for workouts too as they're sweat resistant. Highly recommend for anyone looking for quality wireless earbuds under 3000!",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-08'),
    purchase_date: new Date('2024-02-02'),
    helpful_votes: 22,
    total_votes: 25,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Arjun Singh",
    rating: 4,
    title: "Good earbuds but connectivity issues",
    text: "Overall these are good earbuds with excellent sound quality. Bass is punchy and vocals are clear. The active noise cancellation is quite effective. However, I've experienced some connectivity issues where the left earbud sometimes disconnects from phone. It happens randomly and is quite annoying during calls. The touch controls are responsive though. Battery life is good as advertised. For the price, they're decent but the connectivity bug needs fixing.",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-10'),
    purchase_date: new Date('2024-02-05'),
    helpful_votes: 11,
    total_votes: 16,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Vikash Jha",
    rating: 1,
    title: "Poor quality, stopped working in 1 week",
    text: "Extremely disappointed with this purchase. The earbuds stopped working completely after just one week of use. Initially the sound was okay but nothing exceptional for the price. The right earbud started having charging issues after 3 days and then completely died. Customer service is also very poor - they're not responding to my complaints. The build quality feels cheap and flimsy. Save your money and buy something else. Complete waste of money!",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-12'),
    purchase_date: new Date('2024-02-01'),
    helpful_votes: 8,
    total_votes: 15,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Deepak Chandra",
    rating: 4,
    title: "Great for gym and running",
    text: "I bought these primarily for gym and jogging, and they work perfectly for sports activities. They stay in place even during intense workouts and the sweat resistance is real. Sound quality is good with decent bass for workout music. The quick charge feature is very useful - 15 minutes gives almost 2 hours of playback. Only complaint is that the case is a bit bulky for pocket storage. Overall great value for fitness enthusiasts!",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-14'),
    purchase_date: new Date('2024-02-07'),
    helpful_votes: 14,
    total_votes: 17,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Manish Agrawal",
    rating: 3,
    title: "Average performance, decent price",
    text: "These earbuds are okay for the price point. Sound quality is decent but not exceptional - lacks the clarity of premium brands. Noise cancellation works but not as effective as advertised. Battery life is good though, easily lasts my daily commute. The case design is nice and the earbuds fit comfortably. For this price range, they're acceptable but don't expect audiophile level performance. Good budget option if you're not too picky about sound quality.",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-16'),
    purchase_date: new Date('2024-02-10'),
    helpful_votes: 6,
    total_votes: 11,
    images: []
  },

  // Reviews for Organic Face Serum - Beauty product with effectiveness themes  
  {
    id: uuidv4(),
    user_name: "Sneha Iyer",
    rating: 5,
    title: "Amazing results in just 2 weeks!",
    text: "This Vitamin C serum is absolutely incredible! I've been using it for 2 weeks now and can already see visible improvement in my skin brightness and texture. My dark spots are fading and my skin looks more radiant. The consistency is perfect - not too thick or runny. It absorbs quickly without leaving sticky residue. No irritation or breakouts which I was worried about. The packaging is also premium with dropper bottle. Definitely worth every rupee and I'm ordering another bottle!",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-18'),
    purchase_date: new Date('2024-02-05'),
    helpful_votes: 28,
    total_votes: 32,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Pooja Mehta",
    rating: 4,
    title: "Good serum but strong smell",
    text: "The serum works well for brightening and I can see some improvement in my skin tone after 3 weeks of use. My acne scars are slowly fading. However, the smell is quite strong and medicinal which I don't particularly like. It does absorb well and doesn't cause any irritation on my sensitive skin. The dropper packaging is hygienic. For the ingredients and results, the price is reasonable. Would buy again despite the smell issue.",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-20'),
    purchase_date: new Date('2024-02-01'),
    helpful_votes: 15,
    total_votes: 19,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Ritika Joshi",
    rating: 2,
    title: "Caused breakouts on my skin",
    text: "Unfortunately this serum didn't work for my skin. I used it for a week and it caused breakouts and irritation around my cheek area. I have combination skin and usually vitamin C works well for me but this particular formula seems too strong. The texture is nice and it spreads evenly but the reaction was immediate. Had to stop using it. Maybe it works for others but definitely not suitable for sensitive or reactive skin types.",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-22'),
    purchase_date: new Date('2024-02-08'),
    helpful_votes: 7,
    total_votes: 14,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Divya Nair",
    rating: 4,
    title: "Slow but steady results",
    text: "I've been using this serum for about a month now and the results are gradual but positive. My skin definitely looks brighter and more even toned. The fine lines around my eyes seem to be reducing slowly. It's gentle on skin and hasn't caused any irritation. The 30ml bottle lasts quite long as you only need 2-3 drops. The only downside is that results take time to show - don't expect overnight miracles. Good quality serum for the price.",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-24'),
    purchase_date: new Date('2024-01-25'),
    helpful_votes: 18,
    total_votes: 22,
    images: []
  },

  // Reviews for Smart Fitness Tracker - Wearable tech with feature themes
  {
    id: uuidv4(),
    user_name: "Amit Patel",
    rating: 5,
    title: "Perfect fitness companion!",
    text: "This smartwatch has completely changed my fitness routine! The heart rate monitoring is very accurate compared to my gym equipment. Sleep tracking gives detailed insights about my sleep quality. I love the variety of workout modes - it automatically detects when I start running or cycling. GPS tracking is precise and the battery easily lasts 5-6 days with all features enabled. The display is bright and readable even in sunlight. App connectivity is smooth and data syncing is instant. Excellent value for money!",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-26'),
    purchase_date: new Date('2024-02-15'),
    helpful_votes: 31,
    total_votes: 35,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Suresh Gupta",
    rating: 3,
    title: "Good features but accuracy issues",
    text: "The watch has many useful features and the build quality seems decent. However, I've noticed some accuracy issues with step counting - it often overcounts steps when I'm just moving my hands. The heart rate sensor works okay but sometimes gives inconsistent readings during workouts. Sleep tracking is interesting but not sure how accurate it is. Battery life is good though, lasts about 5 days. For this price, it's acceptable but don't expect medical-grade accuracy.",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-02-28'),
    purchase_date: new Date('2024-02-18'),
    helpful_votes: 9,
    total_votes: 16,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Ravi Sharma",
    rating: 4,
    title: "Great smartwatch for beginners",
    text: "As someone new to fitness tracking, this watch is perfect. It's easy to set up and use. The interface is intuitive and the app is user-friendly. I particularly like the reminders to move and drink water. The notification feature works well with my phone. GPS tracking during walks is accurate. The only issue is that the strap feels a bit cheap and I'm worried about its durability. Otherwise, it's a good entry-level smartwatch with comprehensive features.",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-03-02'),
    purchase_date: new Date('2024-02-20'),
    helpful_votes: 16,
    total_votes: 21,
    images: []
  },

  // Reviews for Handwoven Jute Bags - Eco-friendly product with sustainability themes
  {
    id: uuidv4(),
    user_name: "Eco Warrior",
    rating: 5,
    title: "Perfect eco-friendly alternative!",
    text: "These jute bags are exactly what I needed to replace plastic bags! The quality is excellent - strong, well-woven, and the handles are very sturdy. I can easily carry 10-12 kgs of groceries in the large bag. The different sizes are perfect for various shopping needs. I love that they're completely natural and biodegradable. The craftsmanship is beautiful and you can see the care taken in making them. Great initiative for sustainable living. Highly recommend to everyone who wants to go plastic-free!",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-03-04'),
    purchase_date: new Date('2024-02-25'),
    helpful_votes: 24,
    total_votes: 27,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Priya Green",
    rating: 4,
    title: "Good quality but could be bigger",
    text: "The bags are well-made and feel durable. The jute quality is good and the handles are strong enough for heavy items. I appreciate the eco-friendly aspect and have been using them for all my grocery shopping. The weaving is neat and looks nice. My only complaint is that even the 'large' size is not as big as I expected. Would love if they had an extra-large option. But overall, happy with the purchase and supporting sustainable products.",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-03-06'),
    purchase_date: new Date('2024-02-28'),
    helpful_votes: 11,
    total_votes: 15,
    images: []
  },
  {
    id: uuidv4(),
    user_name: "Green Living",
    rating: 3,
    title: "Decent bags but smell issues",
    text: "The jute bags are functional and well-made. They're strong and can hold a good amount of items. However, they have a very strong natural jute smell that hasn't gone away even after multiple uses and airing. Some people might not mind it but I find it quite overpowering. The bags also shed some fibers initially. Apart from these issues, they serve the purpose of being plastic alternatives. Fair for the price but the smell is bothersome.",
    language: "en",
    verified_purchase: true,
    review_date: new Date('2024-03-08'),
    purchase_date: new Date('2024-03-01'),
    helpful_votes: 6,
    total_votes: 12,
    images: []
  }
];

// Generate additional reviews to create robust datasets
function generateAdditionalReviews(baseReviews) {
  const additionalReviews = [];
  const sentiments = ['positive', 'neutral', 'negative'];
  const ratings = { positive: [4, 5], neutral: [3], negative: [1, 2] };
  
  baseReviews.forEach(review => {
    const productId = review.product_id;
    
    // Generate 10-15 additional reviews per product for rich analysis
    for (let i = 0; i < 12; i++) {
      const sentiment = sentiments[Math.floor(Math.random() * sentiments.length)];
      const rating = ratings[sentiment][Math.floor(Math.random() * ratings[sentiment].length)];
      
      additionalReviews.push({
        id: uuidv4(),
        product_id: productId,
        user_name: generateRandomName(),
        rating: rating,
        title: generateTitle(sentiment, rating),
        text: generateReviewText(sentiment, rating),
        language: "en",
        verified_purchase: Math.random() > 0.2, // 80% verified
        review_date: generateRandomDate(),
        purchase_date: generateRandomDate(true),
        helpful_votes: Math.floor(Math.random() * 20),
        total_votes: Math.floor(Math.random() * 30) + 5,
        images: []
      });
    }
  });
  
  return additionalReviews;
}

// Helper functions for generating random data
function generateRandomName() {
  const firstNames = ['Amit', 'Priya', 'Rahul', 'Sneha', 'Vikash', 'Anjali', 'Deepak', 'Meera', 'Suresh', 'Kavya'];
  const lastNames = ['Sharma', 'Patel', 'Kumar', 'Singh', 'Gupta', 'Iyer', 'Reddy', 'Nair', 'Joshi', 'Agrawal'];
  
  return `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
}

function generateTitle(sentiment, rating) {
  const titles = {
    positive: [
      "Excellent product, highly recommended!",
      "Great value for money!",
      "Perfect quality and fast delivery",
      "Very satisfied with purchase",
      "Outstanding product quality"
    ],
    neutral: [
      "Decent product, average quality",
      "Okay for the price",
      "Mixed feelings about this",
      "Average experience",
      "Not bad, not great"
    ],
    negative: [
      "Disappointed with quality",
      "Not worth the money",
      "Poor quality, returning it",
      "Expected better",
      "Waste of money"
    ]
  };
  
  return titles[sentiment][Math.floor(Math.random() * titles[sentiment].length)];
}

function generateReviewText(sentiment, rating) {
  const texts = {
    positive: [
      "Really happy with this purchase! The quality is excellent and delivery was super fast. Would definitely recommend to others.",
      "Amazing product with great build quality. Exactly as described and works perfectly. Five stars!",
      "Exceeded my expectations! The quality is top-notch and the price is very reasonable. Will buy again.",
      "Fantastic product! Great quality, good packaging, and quick delivery. Very satisfied customer.",
      "Love this product! It's exactly what I needed and the quality is impressive for this price range."
    ],
    neutral: [
      "The product is okay, nothing exceptional but serves the purpose. Quality is average for the price.",
      "Decent product but could be better. It works fine but I've seen better quality elsewhere.",
      "It's an okay product. Quality is acceptable and it does what it's supposed to do. Average experience.",
      "The product is fine, meets basic expectations. Not outstanding but not terrible either.",
      "Fair quality for the price. It works as expected but nothing special about it."
    ],
    negative: [
      "Very disappointed with this purchase. The quality is poor and not worth the money. Would not recommend.",
      "Poor quality product. It broke within a few days of use. Customer service is also not helpful.",
      "Not happy with the quality. The product looks cheap and feels flimsy. Returning it.",
      "Waste of money! The product is nothing like described. Very poor quality and disappointing.",
      "Extremely disappointed. The quality is terrible and it stopped working after few uses. Avoid this."
    ]
  };
  
  return texts[sentiment][Math.floor(Math.random() * texts[sentiment].length)];
}

function generateRandomDate(isPurchase = false) {
  const start = new Date('2024-01-01');
  const end = new Date('2024-03-10');
  const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  
  if (isPurchase) {
    // Purchase date should be before review date
    date.setDate(date.getDate() - Math.floor(Math.random() * 30));
  }
  
  return date;
}

// Demo scenarios for showcasing AI capabilities
const demoScenarios = [
  {
    name: "High-Quality Product with Mixed Reviews",
    description: "Premium Cotton Kurta with mostly positive reviews but some sizing complaints",
    product_index: 0,
    expected_insights: [
      "Overall positive sentiment (75-80%)",
      "Quality theme dominance", 
      "Sizing concerns as improvement area",
      "High recommendation score"
    ]
  },
  {
    name: "Tech Product with Performance Issues",
    description: "Bluetooth Earbuds with great features but connectivity problems",
    product_index: 1,
    expected_insights: [
      "Mixed sentiment pattern",
      "Performance vs reliability trade-off",
      "Technical issue themes",
      "Price-value perception analysis"
    ]
  },
  {
    name: "Beauty Product with Effectiveness Debate", 
    description: "Vitamin C Serum with varying skin reactions",
    product_index: 2,
    expected_insights: [
      "Polarized reviews pattern",
      "Effectiveness themes",
      "Skin sensitivity considerations",
      "Individual variation analysis"
    ]
  },
  {
    name: "Fitness Wearable with Feature Complexity",
    description: "Smartwatch with comprehensive features but accuracy concerns",
    product_index: 3,
    expected_insights: [
      "Feature richness vs accuracy",
      "Beginner-friendly themes",
      "Technology adoption patterns",
      "Value proposition analysis"
    ]
  },
  {
    name: "Eco-Friendly Product with Sustainability Themes",
    description: "Jute Bags highlighting environmental consciousness",
    product_index: 4,
    expected_insights: [
      "Sustainability theme dominance",
      "Environmental impact discussions",
      "Quality vs purpose balance",
      "Conscious consumer behavior"
    ]
  }
];

// Link reviews to products
sampleReviews.forEach((review, index) => {
  const productIndex = Math.floor(index / 5); // 5 reviews per product initially
  if (productIndex < sampleProducts.length) {
    review.product_id = sampleProducts[productIndex].id;
  }
});

module.exports = {
  sampleProducts,
  sampleReviews,
  generateAdditionalReviews,
  demoScenarios,
  
  // Helper function to get complete dataset
  getCompleteDataset() {
    const baseReviews = sampleReviews.map(review => ({
      ...review,
      source: 'seed_data',
      moderation_status: 'approved'
    }));
    
    const additionalReviews = generateAdditionalReviews(baseReviews).map(review => ({
      ...review,
      source: 'generated',
      moderation_status: 'approved'
    }));
    
    return {
      products: sampleProducts,
      reviews: [...baseReviews, ...additionalReviews],
      scenarios: demoScenarios
    };
  }
};

