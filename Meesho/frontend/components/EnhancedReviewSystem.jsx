import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Chip,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Tabs,
  Tab,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  Badge,
  LinearProgress,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Paper,
  Avatar,
  Rating,
  Switch,
  FormControlLabel,
  Slider,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import {
  Search as SearchIcon,
  Translate as TranslateIcon,
  Mic as MicIcon,
  Upload as UploadIcon,
  FilterList as FilterIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Star as StarIcon,
  StarBorder as StarBorderIcon,
  ExpandMore as ExpandMoreIcon,
  Language as LanguageIcon,
  VolumeUp as VolumeUpIcon,
  Analytics as AnalyticsIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  Share as ShareIcon,
  ThumbUp as ThumbUpIcon,
  ThumbDown as ThumbDownIcon,
  Comment as CommentIcon,
  Category as CategoryIcon,
  SentimentSatisfied as SentimentSatisfiedIcon,
  SentimentDissatisfied as SentimentDissatisfiedIcon,
  SentimentNeutral as SentimentNeutralIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
} from "@mui/icons-material";
import { styled } from "@mui/material/styles";

// Styled components
const StyledCard = styled(Card)(({ theme }) => ({
  marginBottom: theme.spacing(2),
  transition: "all 0.3s ease-in-out",
  "&:hover": {
    transform: "translateY(-2px)",
    boxShadow: theme.shadows[8],
  },
}));

const ThemeChip = styled(Chip)(({ theme, sentiment }) => ({
  margin: theme.spacing(0.5),
  cursor: "pointer",
  transition: "all 0.2s ease-in-out",
  "&:hover": {
    transform: "scale(1.05)",
  },
  backgroundColor:
    sentiment === "positive"
      ? theme.palette.success.light
      : sentiment === "negative"
      ? theme.palette.error.light
      : theme.palette.grey[300],
  color: sentiment === "neutral" ? theme.palette.text.primary : "white",
}));

const SearchContainer = styled(Box)(({ theme }) => ({
  position: "sticky",
  top: 0,
  zIndex: 1000,
  backgroundColor: theme.palette.background.paper,
  padding: theme.spacing(2),
  borderBottom: `1px solid ${theme.palette.divider}`,
}));

const ReviewCard = styled(Card)(({ theme, sentiment }) => ({
  marginBottom: theme.spacing(1),
  borderLeft: `4px solid ${
    sentiment === "positive"
      ? theme.palette.success.main
      : sentiment === "negative"
      ? theme.palette.error.main
      : theme.palette.grey[400]
  }`,
}));

// Main Enhanced Review System Component
const EnhancedReviewSystem = ({ productId, productName }) => {
  // State management
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Review data states
  const [reviews, setReviews] = useState([]);
  const [themes, setThemes] = useState([]);
  const [classification, setClassification] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [languageStats, setLanguageStats] = useState(null);
  const [voiceStats, setVoiceStats] = useState(null);

  // UI states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("en");
  const [selectedTheme, setSelectedTheme] = useState(null);
  const [filters, setFilters] = useState({
    rating: null,
    sentiment: null,
    verified: false,
    category: null,
  });
  const [showFilters, setShowFilters] = useState(false);
  const [voiceRecording, setVoiceRecording] = useState(false);
  const [translationMode, setTranslationMode] = useState(false);

  // Dialog states
  const [themeDialogOpen, setThemeDialogOpen] = useState(false);
  const [voiceDialogOpen, setVoiceDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);

  // Pagination
  const [pagination, setPagination] = useState({
    page: 0,
    limit: 20,
    total: 0,
    hasMore: false,
  });

  // API base URL
  const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:3000/api";

  // Load initial data
  useEffect(() => {
    if (productId) {
      loadInitialData();
    }
  }, [productId]);

  // Load initial data function
  const loadInitialData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadReviews(),
        loadThemes(),
        loadClassification(),
        loadLanguageStats(),
        loadVoiceStats(),
      ]);
    } catch (err) {
      setError("Failed to load initial data");
      console.error("Error loading initial data:", err);
    } finally {
      setLoading(false);
    }
  };

  // Load reviews
  const loadReviews = async () => {
    try {
      const response = await fetch(`${API_BASE}/reviews/product/${productId}`);
      const data = await response.json();
      if (data.success) {
        setReviews(data.data);
        setPagination((prev) => ({
          ...prev,
          total: data.data.length,
        }));
      }
    } catch (err) {
      console.error("Error loading reviews:", err);
    }
  };

  // Load themes
  const loadThemes = async () => {
    try {
      const response = await fetch(
        `${API_BASE}/enhanced-reviews/themes/${productId}/clickable`
      );
      const data = await response.json();
      if (data.success) {
        setThemes(data.data);
      }
    } catch (err) {
      console.error("Error loading themes:", err);
    }
  };

  // Load classification
  const loadClassification = async () => {
    try {
      const response = await fetch(
        `${API_BASE}/enhanced-reviews/product/${productId}/classification`
      );
      const data = await response.json();
      if (data.success) {
        setClassification(data.data);
      }
    } catch (err) {
      console.error("Error loading classification:", err);
    }
  };

  // Load language statistics
  const loadLanguageStats = async () => {
    try {
      const response = await fetch(
        `${API_BASE}/enhanced-reviews/language-stats?productId=${productId}`
      );
      const data = await response.json();
      if (data.success) {
        setLanguageStats(data.data);
      }
    } catch (err) {
      console.error("Error loading language stats:", err);
    }
  };

  // Load voice statistics
  const loadVoiceStats = async () => {
    try {
      const response = await fetch(
        `${API_BASE}/enhanced-reviews/voice-stats?productId=${productId}`
      );
      const data = await response.json();
      if (data.success) {
        setVoiceStats(data.data);
      }
    } catch (err) {
      console.error("Error loading voice stats:", err);
    }
  };

  // Search reviews
  const searchReviews = async (query, filters = {}) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/enhanced-reviews/search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query,
          filters,
          limit: pagination.limit,
          offset: pagination.page * pagination.limit,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setSearchResults(data.data.results);
        setPagination((prev) => ({
          ...prev,
          total: data.data.total_matches,
          hasMore: data.data.pagination.has_more,
        }));
      }
    } catch (err) {
      setError("Search failed");
      console.error("Error searching reviews:", err);
    } finally {
      setLoading(false);
    }
  };

  // Translate reviews
  const translateReviews = async (targetLanguage) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/enhanced-reviews/translate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          target_language: targetLanguage,
          translate_title: true,
          translate_metadata: false,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setSuccess(`Reviews translated to ${targetLanguage}`);
        await loadReviews(); // Reload reviews to show translations
      }
    } catch (err) {
      setError("Translation failed");
      console.error("Error translating reviews:", err);
    } finally {
      setLoading(false);
    }
  };

  // Handle search
  const handleSearch = useCallback(() => {
    if (searchQuery.trim()) {
      searchReviews(searchQuery, filters);
    }
  }, [searchQuery, filters]);

  // Handle theme click
  const handleThemeClick = (theme) => {
    setSelectedTheme(theme);
    setThemeDialogOpen(true);
  };

  // Handle voice recording
  const handleVoiceRecording = () => {
    setVoiceRecording(!voiceRecording);
    setVoiceDialogOpen(true);
  };

  // Handle file import
  const handleFileImport = (event) => {
    const file = event.target.files[0];
    if (file) {
      importDataset(file);
    }
  };

  // Import dataset
  const importDataset = async (file) => {
    setLoading(true);
    const formData = new FormData();
    formData.append("dataset", file);
    formData.append("product_id", productId);
    formData.append("auto_create_products", "true");
    formData.append("trigger_ai_analysis", "true");

    try {
      const response = await fetch(
        `${API_BASE}/enhanced-reviews/import-dataset`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();
      if (data.success) {
        setSuccess(
          `Dataset imported successfully: ${data.data.results.summary.total_processed} items processed`
        );
        await loadInitialData(); // Reload all data
      }
    } catch (err) {
      setError("Import failed");
      console.error("Error importing dataset:", err);
    } finally {
      setLoading(false);
    }
  };

  // Tab change handler
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  // Filter change handler
  const handleFilterChange = (filterType, value) => {
    setFilters((prev) => ({
      ...prev,
      [filterType]: value,
    }));
  };

  // Clear filters
  const clearFilters = () => {
    setFilters({
      rating: null,
      sentiment: null,
      verified: false,
      category: null,
    });
    setSearchQuery("");
    setSearchResults([]);
  };

  // Render search bar
  const renderSearchBar = () => (
    <SearchContainer>
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={12} md={8}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Search reviews by keywords, features, or themes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSearch()}
            InputProps={{
              startAdornment: <SearchIcon color="action" sx={{ mr: 1 }} />,
              endAdornment: (
                <IconButton onClick={handleSearch} disabled={loading}>
                  {loading ? <CircularProgress size={20} /> : <SearchIcon />}
                </IconButton>
              ),
            }}
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <Box display="flex" gap={1}>
            <Button
              variant="outlined"
              startIcon={<FilterIcon />}
              onClick={() => setShowFilters(!showFilters)}
            >
              Filters
            </Button>
            <Button
              variant="outlined"
              startIcon={<TranslateIcon />}
              onClick={() => setTranslationMode(!translationMode)}
            >
              Translate
            </Button>
            <Button
              variant="outlined"
              startIcon={<MicIcon />}
              onClick={handleVoiceRecording}
            >
              Voice
            </Button>
            <Button
              variant="outlined"
              startIcon={<UploadIcon />}
              component="label"
            >
              Import
              <input
                type="file"
                hidden
                accept=".json"
                onChange={handleFileImport}
              />
            </Button>
          </Box>
        </Grid>
      </Grid>

      {/* Filters Panel */}
      {showFilters && (
        <Box
          mt={2}
          p={2}
          border="1px solid"
          borderColor="divider"
          borderRadius={1}
        >
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth>
                <InputLabel>Rating</InputLabel>
                <Select
                  value={filters.rating || ""}
                  onChange={(e) => handleFilterChange("rating", e.target.value)}
                >
                  <MenuItem value="">All Ratings</MenuItem>
                  <MenuItem value={5}>5 Stars</MenuItem>
                  <MenuItem value={4}>4 Stars</MenuItem>
                  <MenuItem value={3}>3 Stars</MenuItem>
                  <MenuItem value={2}>2 Stars</MenuItem>
                  <MenuItem value={1}>1 Star</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth>
                <InputLabel>Sentiment</InputLabel>
                <Select
                  value={filters.sentiment || ""}
                  onChange={(e) =>
                    handleFilterChange("sentiment", e.target.value)
                  }
                >
                  <MenuItem value="">All Sentiments</MenuItem>
                  <MenuItem value="positive">Positive</MenuItem>
                  <MenuItem value="neutral">Neutral</MenuItem>
                  <MenuItem value="negative">Negative</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth>
                <InputLabel>Language</InputLabel>
                <Select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                >
                  <MenuItem value="en">English</MenuItem>
                  <MenuItem value="hi">Hindi</MenuItem>
                  <MenuItem value="bn">Bengali</MenuItem>
                  <MenuItem value="ta">Tamil</MenuItem>
                  <MenuItem value="te">Telugu</MenuItem>
                  <MenuItem value="ml">Malayalam</MenuItem>
                  <MenuItem value="kn">Kannada</MenuItem>
                  <MenuItem value="gu">Gujarati</MenuItem>
                  <MenuItem value="mr">Marathi</MenuItem>
                  <MenuItem value="pa">Punjabi</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Box display="flex" alignItems="center" gap={1}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={filters.verified}
                      onChange={(e) =>
                        handleFilterChange("verified", e.target.checked)
                      }
                    />
                  }
                  label="Verified Only"
                />
                <Button size="small" onClick={clearFilters}>
                  Clear
                </Button>
              </Box>
            </Grid>
          </Grid>
        </Box>
      )}
    </SearchContainer>
  );

  // Render theme summary
  const renderThemeSummary = () => (
    <Box mb={3}>
      <Typography variant="h6" gutterBottom>
        Review Themes & Categories
      </Typography>
      <Box display="flex" flexWrap="wrap" gap={1}>
        {themes.map((theme) => (
          <ThemeChip
            key={theme.id}
            label={`${theme.name} (${theme.frequency})`}
            sentiment={
              theme.sentiment_score > 0.1
                ? "positive"
                : theme.sentiment_score < -0.1
                ? "negative"
                : "neutral"
            }
            onClick={() => handleThemeClick(theme)}
            icon={
              theme.sentiment_score > 0.1 ? (
                <SentimentSatisfiedIcon />
              ) : theme.sentiment_score < -0.1 ? (
                <SentimentDissatisfiedIcon />
              ) : (
                <SentimentNeutralIcon />
              )
            }
          />
        ))}
      </Box>
    </Box>
  );

  // Render review list
  const renderReviewList = () => {
    const reviewsToShow = searchResults.length > 0 ? searchResults : reviews;

    return (
      <Box>
        {reviewsToShow.map((review) => (
          <ReviewCard key={review.id} sentiment={review.ai_sentiment}>
            <CardContent>
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="flex-start"
                mb={1}
              >
                <Box display="flex" alignItems="center" gap={1}>
                  <Avatar sx={{ width: 32, height: 32 }}>
                    {review.user_name?.charAt(0) || "A"}
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle2">
                      {review.user_name || "Anonymous"}
                    </Typography>
                    <Rating value={review.rating} readOnly size="small" />
                  </Box>
                </Box>
                <Box display="flex" alignItems="center" gap={1}>
                  <Chip
                    size="small"
                    label={review.ai_sentiment}
                    color={
                      review.ai_sentiment === "positive"
                        ? "success"
                        : review.ai_sentiment === "negative"
                        ? "error"
                        : "default"
                    }
                  />
                  <Chip
                    size="small"
                    label={review.language?.toUpperCase()}
                    variant="outlined"
                  />
                </Box>
              </Box>

              {review.title && (
                <Typography variant="h6" gutterBottom>
                  {review.title}
                </Typography>
              )}

              <Typography variant="body2" paragraph>
                {review.text}
              </Typography>

              {review.ai_themes && review.ai_themes.length > 0 && (
                <Box display="flex" flexWrap="wrap" gap={0.5} mb={1}>
                  {review.ai_themes.map((theme, index) => (
                    <Chip
                      key={index}
                      size="small"
                      label={theme}
                      variant="outlined"
                    />
                  ))}
                </Box>
              )}

              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
              >
                <Typography variant="caption" color="text.secondary">
                  {new Date(review.review_date).toLocaleDateString()}
                </Typography>
                <Box display="flex" gap={1}>
                  <IconButton size="small">
                    <ThumbUpIcon />
                  </IconButton>
                  <IconButton size="small">
                    <ThumbDownIcon />
                  </IconButton>
                  <IconButton size="small">
                    <CommentIcon />
                  </IconButton>
                </Box>
              </Box>
            </CardContent>
          </ReviewCard>
        ))}
      </Box>
    );
  };

  // Render statistics
  const renderStatistics = () => (
    <Grid container spacing={3}>
      <Grid item xs={12} md={6}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Language Distribution
            </Typography>
            {languageStats?.language_distribution?.map((lang) => (
              <Box
                key={lang.language}
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                mb={1}
              >
                <Typography variant="body2">{lang.language_name}</Typography>
                <Box display="flex" alignItems="center" gap={1}>
                  <LinearProgress
                    variant="determinate"
                    value={lang.percentage}
                    sx={{ width: 100, height: 8, borderRadius: 4 }}
                  />
                  <Typography variant="body2">{lang.percentage}%</Typography>
                </Box>
              </Box>
            ))}
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={6}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Voice Input Statistics
            </Typography>
            {voiceStats && (
              <Box>
                <Typography variant="body2">
                  Total Voice Reviews: {voiceStats.total_voice_reviews}
                </Typography>
                <Typography variant="body2">
                  Average Rating: {voiceStats.average_rating}
                </Typography>
                <Typography variant="body2">
                  Most Common Language:{" "}
                  {voiceStats.language_distribution[0]?.language_name}
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );

  // Render theme dialog
  const renderThemeDialog = () => (
    <Dialog
      open={themeDialogOpen}
      onClose={() => setThemeDialogOpen(false)}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>{selectedTheme?.name} - Theme Analysis</DialogTitle>
      <DialogContent>
        {selectedTheme && (
          <Box>
            <Typography variant="h6" gutterBottom>
              Sentiment Distribution
            </Typography>
            <Grid container spacing={2} mb={3}>
              <Grid item xs={4}>
                <Box
                  textAlign="center"
                  p={2}
                  bgcolor="success.light"
                  borderRadius={1}
                >
                  <Typography variant="h4" color="success.contrastText">
                    {selectedTheme.sentiment_distribution.positive}
                  </Typography>
                  <Typography variant="body2" color="success.contrastText">
                    Positive
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={4}>
                <Box
                  textAlign="center"
                  p={2}
                  bgcolor="grey.300"
                  borderRadius={1}
                >
                  <Typography variant="h4" color="text.primary">
                    {selectedTheme.sentiment_distribution.neutral}
                  </Typography>
                  <Typography variant="body2" color="text.primary">
                    Neutral
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={4}>
                <Box
                  textAlign="center"
                  p={2}
                  bgcolor="error.light"
                  borderRadius={1}
                >
                  <Typography variant="h4" color="error.contrastText">
                    {selectedTheme.sentiment_distribution.negative}
                  </Typography>
                  <Typography variant="body2" color="error.contrastText">
                    Negative
                  </Typography>
                </Box>
              </Grid>
            </Grid>

            <Typography variant="h6" gutterBottom>
              Key Phrases
            </Typography>
            <Box display="flex" flexWrap="wrap" gap={1} mb={3}>
              {selectedTheme.key_phrases?.map((phrase, index) => (
                <Chip key={index} label={phrase} variant="outlined" />
              ))}
            </Box>

            <Typography variant="h6" gutterBottom>
              Business Impact
            </Typography>
            <Typography variant="body2" paragraph>
              {selectedTheme.business_impact}
            </Typography>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setThemeDialogOpen(false)}>Close</Button>
      </DialogActions>
    </Dialog>
  );

  // Render voice dialog
  const renderVoiceDialog = () => (
    <Dialog
      open={voiceDialogOpen}
      onClose={() => setVoiceDialogOpen(false)}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>Voice Review Input</DialogTitle>
      <DialogContent>
        <Box textAlign="center" py={4}>
          <MicIcon
            sx={{
              fontSize: 64,
              color: voiceRecording ? "error.main" : "grey.400",
            }}
          />
          <Typography variant="h6" gutterBottom>
            {voiceRecording ? "Recording..." : "Click to start recording"}
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Speak your review in any Indian language. The system will
            automatically detect the language and convert it to text.
          </Typography>

          <Box mt={3}>
            <FormControl fullWidth margin="normal">
              <InputLabel>Rating</InputLabel>
              <Select value={5} onChange={() => {}}>
                <MenuItem value={1}>1 Star</MenuItem>
                <MenuItem value={2}>2 Stars</MenuItem>
                <MenuItem value={3}>3 Stars</MenuItem>
                <MenuItem value={4}>4 Stars</MenuItem>
                <MenuItem value={5}>5 Stars</MenuItem>
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Review Title (Optional)"
              margin="normal"
              placeholder="Enter a title for your review"
            />
          </Box>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setVoiceDialogOpen(false)}>Cancel</Button>
        <Button
          variant="contained"
          onClick={() => setVoiceRecording(!voiceRecording)}
          color={voiceRecording ? "error" : "primary"}
        >
          {voiceRecording ? "Stop Recording" : "Start Recording"}
        </Button>
      </DialogActions>
    </Dialog>
  );

  // Main render
  return (
    <Container maxWidth="xl">
      {/* Header */}
      <Box mb={3}>
        <Typography variant="h4" gutterBottom>
          Enhanced Review System
        </Typography>
        <Typography variant="subtitle1" color="text.secondary">
          {productName} - Advanced Review Analysis & Management
        </Typography>
      </Box>

      {/* Alerts */}
      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert
          severity="success"
          onClose={() => setSuccess(null)}
          sx={{ mb: 2 }}
        >
          {success}
        </Alert>
      )}

      {/* Search Bar */}
      {renderSearchBar()}

      {/* Main Content */}
      <Box mt={3}>
        <Tabs value={activeTab} onChange={handleTabChange} sx={{ mb: 3 }}>
          <Tab label="Review Summary" />
          <Tab label="All Reviews" />
          <Tab label="Search Results" />
          <Tab label="Statistics" />
        </Tabs>

        {activeTab === 0 && (
          <Box>
            {renderThemeSummary()}
            {classification && (
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    AI Classification Summary
                  </Typography>
                  <Typography variant="body2" paragraph>
                    {classification.summary}
                  </Typography>
                </CardContent>
              </Card>
            )}
          </Box>
        )}

        {activeTab === 1 && renderReviewList()}
        {activeTab === 2 && renderReviewList()}
        {activeTab === 3 && renderStatistics()}
      </Box>

      {/* Dialogs */}
      {renderThemeDialog()}
      {renderVoiceDialog()}

      {/* Loading Overlay */}
      {loading && (
        <Box
          position="fixed"
          top={0}
          left={0}
          right={0}
          bottom={0}
          bgcolor="rgba(0,0,0,0.5)"
          display="flex"
          alignItems="center"
          justifyContent="center"
          zIndex={9999}
        >
          <Box textAlign="center">
            <CircularProgress size={60} />
            <Typography variant="h6" color="white" mt={2}>
              Processing...
            </Typography>
          </Box>
        </Box>
      )}
    </Container>
  );
};

export default EnhancedReviewSystem;
