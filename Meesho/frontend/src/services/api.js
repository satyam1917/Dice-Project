import axios from "axios";

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:3000/api";

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    console.log(
      `Making ${config.method?.toUpperCase()} request to ${config.url}`
    );
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error("API Error:", error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Health check
export const checkHealth = () => api.get("/health");

// Products API
export const getProducts = () => api.get("/products");
export const getProduct = (id) => api.get(`/products/${id}`);
export const createProduct = (data) => api.post("/products", data);

// Reviews API
export const getReviews = (params = {}) => api.get("/reviews", { params });
export const getProductReviews = (productId) =>
  api.get(`/reviews/product/${productId}`);
export const getReviewSummary = (productId) =>
  api.get(`/reviews/product/${productId}/summary`);
export const getReviewThemes = (productId) =>
  api.get(`/reviews/product/${productId}/themes`);
export const createReview = (productId, data) =>
  api.post(`/reviews/product/${productId}`, data);

// Enhanced Reviews API
export const getReviewClassification = (productId) =>
  api.get(`/enhanced-reviews/product/${productId}/classification`);

export const searchReviews = (data) =>
  api.post("/enhanced-reviews/search", data);

export const translateReviews = (data) =>
  api.post("/enhanced-reviews/translate", data);

export const processVoiceInput = (formData) =>
  api.post("/enhanced-reviews/voice-input", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

export const importDataset = (formData) =>
  api.post("/enhanced-reviews/import-dataset", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

export const getClickableThemes = (productId, params = {}) =>
  api.get(`/enhanced-reviews/themes/${productId}/clickable`, { params });

export const getLanguageStats = (params = {}) =>
  api.get("/enhanced-reviews/language-stats", { params });

export const getVoiceStats = (params = {}) =>
  api.get("/enhanced-reviews/voice-stats", { params });

export const getSupportedLanguages = () =>
  api.get("/enhanced-reviews/supported-languages");

export const getVoiceFormats = () => api.get("/enhanced-reviews/voice-formats");

// Analytics API
export const getAnalytics = (params = {}) => api.get("/analytics", { params });
export const getAnalyticsEvents = (params = {}) =>
  api.get("/analytics/events", { params });

export default api;


