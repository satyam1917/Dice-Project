import React, { useState, useEffect } from "react";
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  TextField,
  Button,
  Chip,
  Tabs,
  Tab,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Rating,
  IconButton,
  Tooltip,
  Badge,
  LinearProgress,
} from "@mui/material";
import {
  Search as SearchIcon,
  FilterList as FilterIcon,
  Translate as TranslateIcon,
  Star as StarIcon,
  ThumbUp as ThumbUpIcon,
  ThumbDown as ThumbDownIcon,
  SentimentSatisfied as SentimentSatisfiedIcon,
  SentimentDissatisfied as SentimentDissatisfiedIcon,
  SentimentNeutral as SentimentNeutralIcon,
  ExpandMore as ExpandMoreIcon,
  Refresh as RefreshIcon,
  Language as LanguageIcon,
} from "@mui/icons-material";
import { useQuery, useMutation, useQueryClient } from "react-query";
import toast from "react-hot-toast";
import {
  getProducts,
  getProductReviews,
  getReviewClassification,
  searchReviews,
  translateReviews,
  getClickableThemes,
  getSupportedLanguages,
} from "../services/api";

const ReviewSystem = () => {
  const [selectedProduct, setSelectedProduct] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTab, setSelectedTab] = useState(0);
  const [filters, setFilters] = useState({
    rating: "",
    sentiment: "",
    language: "",
  });
  const [themeDialogOpen, setThemeDialogOpen] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState(null);
  const [translationDialogOpen, setTranslationDialogOpen] = useState(false);
  const [targetLanguage, setTargetLanguage] = useState("en");

  const queryClient = useQueryClient();

  // Get products
  const { data: productsData, isLoading: productsLoading } = useQuery(
    "products",
    getProducts
  );

  // Get supported languages
  const { data: languagesData } = useQuery(
    "supportedLanguages",
    getSupportedLanguages
  );

  // Get product reviews
  const { data: reviewsData, isLoading: reviewsLoading } = useQuery(
    ["productReviews", selectedProduct],
    () => getProductReviews(selectedProduct),
    {
      enabled: !!selectedProduct,
    }
  );

  // Get review classification
  const { data: classificationData, isLoading: classificationLoading } =
    useQuery(
      ["reviewClassification", selectedProduct],
      () => getReviewClassification(selectedProduct),
      {
        enabled: !!selectedProduct,
      }
    );

  // Get clickable themes
  const { data: themesData, isLoading: themesLoading } = useQuery(
    ["clickableThemes", selectedProduct],
    () => getClickableThemes(selectedProduct),
    {
      enabled: !!selectedProduct,
    }
  );

  // Search reviews mutation
  const searchMutation = useMutation(searchReviews, {
    onSuccess: (data) => {
      toast.success(`Found ${data.data.total_matches} matching reviews`);
    },
    onError: (error) => {
      toast.error("Search failed");
      console.error("Search error:", error);
    },
  });

  // Translate reviews mutation
  const translateMutation = useMutation(translateReviews, {
    onSuccess: () => {
      toast.success("Reviews translated successfully");
      queryClient.invalidateQueries(["productReviews", selectedProduct]);
      setTranslationDialogOpen(false);
    },
    onError: (error) => {
      toast.error("Translation failed");
      console.error("Translation error:", error);
    },
  });

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      toast.error("Please enter a search query");
      return;
    }

    searchMutation.mutate({
      query: searchQuery,
      filters,
      productId: selectedProduct,
    });
  };

  const handleTranslate = () => {
    if (!selectedProduct) {
      toast.error("Please select a product first");
      return;
    }

    translateMutation.mutate({
      product_id: selectedProduct,
      target_language: targetLanguage,
      translate_title: true,
      translate_metadata: false,
    });
  };

  const handleThemeClick = (theme) => {
    setSelectedTheme(theme);
    setThemeDialogOpen(true);
  };

  const getSentimentIcon = (sentiment) => {
    switch (sentiment) {
      case "positive":
        return <SentimentSatisfiedIcon color="success" />;
      case "negative":
        return <SentimentDissatisfiedIcon color="error" />;
      default:
        return <SentimentNeutralIcon color="warning" />;
    }
  };

  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case "positive":
        return "success";
      case "negative":
        return "error";
      default:
        return "warning";
    }
  };

  const TabPanel = ({ children, value, index, ...other }) => (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`tabpanel-${index}`}
      aria-labelledby={`tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      {/* Header */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        mb={4}
      >
        <Typography variant="h4" component="h1">
          Enhanced Review System
        </Typography>
        <Box display="flex" gap={2}>
          <Button
            variant="outlined"
            startIcon={<TranslateIcon />}
            onClick={() => setTranslationDialogOpen(true)}
            disabled={!selectedProduct}
          >
            Translate Reviews
          </Button>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => {
              queryClient.invalidateQueries([
                "productReviews",
                selectedProduct,
              ]);
              queryClient.invalidateQueries([
                "reviewClassification",
                selectedProduct,
              ]);
              queryClient.invalidateQueries([
                "clickableThemes",
                selectedProduct,
              ]);
            }}
            disabled={!selectedProduct}
          >
            Refresh
          </Button>
        </Box>
      </Box>

      {/* Product Selection */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Select Product
          </Typography>
          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>Choose a product</InputLabel>
            <Select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              label="Choose a product"
            >
              {productsData?.data?.map((product) => (
                <MenuItem key={product.id} value={product.id}>
                  {product.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </CardContent>
      </Card>

      {selectedProduct && (
        <>
          {/* Search and Filters */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Search Reviews
              </Typography>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Search query"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                    InputProps={{
                      endAdornment: (
                        <IconButton
                          onClick={handleSearch}
                          disabled={searchMutation.isLoading}
                        >
                          <SearchIcon />
                        </IconButton>
                      ),
                    }}
                  />
                </Grid>
                <Grid item xs={12} md={2}>
                  <FormControl fullWidth>
                    <InputLabel>Rating</InputLabel>
                    <Select
                      value={filters.rating}
                      onChange={(e) =>
                        setFilters({ ...filters, rating: e.target.value })
                      }
                      label="Rating"
                    >
                      <MenuItem value="">All</MenuItem>
                      <MenuItem value="5">5 Stars</MenuItem>
                      <MenuItem value="4">4 Stars</MenuItem>
                      <MenuItem value="3">3 Stars</MenuItem>
                      <MenuItem value="2">2 Stars</MenuItem>
                      <MenuItem value="1">1 Star</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={2}>
                  <FormControl fullWidth>
                    <InputLabel>Sentiment</InputLabel>
                    <Select
                      value={filters.sentiment}
                      onChange={(e) =>
                        setFilters({ ...filters, sentiment: e.target.value })
                      }
                      label="Sentiment"
                    >
                      <MenuItem value="">All</MenuItem>
                      <MenuItem value="positive">Positive</MenuItem>
                      <MenuItem value="neutral">Neutral</MenuItem>
                      <MenuItem value="negative">Negative</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={2}>
                  <FormControl fullWidth>
                    <InputLabel>Language</InputLabel>
                    <Select
                      value={filters.language}
                      onChange={(e) =>
                        setFilters({ ...filters, language: e.target.value })
                      }
                      label="Language"
                    >
                      <MenuItem value="">All</MenuItem>
                      {languagesData?.data?.translation?.language_codes?.map(
                        (lang) => (
                          <MenuItem key={lang} value={lang}>
                            {languagesData.data.translation.languages[lang]}
                          </MenuItem>
                        )
                      )}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={2}>
                  <Button
                    fullWidth
                    variant="contained"
                    onClick={handleSearch}
                    disabled={searchMutation.isLoading}
                    startIcon={<FilterIcon />}
                  >
                    {searchMutation.isLoading ? (
                      <CircularProgress size={20} />
                    ) : (
                      "Search"
                    )}
                  </Button>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Tabs */}
          <Paper sx={{ width: "100%" }}>
            <Tabs
              value={selectedTab}
              onChange={(e, newValue) => setSelectedTab(newValue)}
              aria-label="review tabs"
            >
              <Tab label="Reviews" />
              <Tab label="Classification" />
              <Tab label="Themes" />
            </Tabs>

            {/* Reviews Tab */}
            <TabPanel value={selectedTab} index={0}>
              {reviewsLoading ? (
                <Box display="flex" justifyContent="center" p={4}>
                  <CircularProgress />
                </Box>
              ) : reviewsData?.data?.length > 0 ? (
                <List>
                  {reviewsData.data.map((review, index) => (
                    <React.Fragment key={review.id}>
                      <ListItem alignItems="flex-start">
                        <ListItemIcon>
                          {getSentimentIcon(review.ai_sentiment)}
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Box display="flex" alignItems="center" gap={1}>
                              <Rating
                                value={review.rating}
                                readOnly
                                size="small"
                              />
                              <Chip
                                label={review.ai_sentiment || "neutral"}
                                color={getSentimentColor(review.ai_sentiment)}
                                size="small"
                              />
                              <Chip
                                label={review.language}
                                size="small"
                                icon={<LanguageIcon />}
                              />
                            </Box>
                          }
                          secondary={
                            <Box>
                              <Typography
                                variant="body2"
                                color="text.primary"
                                sx={{ mt: 1 }}
                              >
                                {review.text}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {new Date(
                                  review.review_date
                                ).toLocaleDateString()}
                              </Typography>
                            </Box>
                          }
                        />
                      </ListItem>
                      {index < reviewsData.data.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              ) : (
                <Alert severity="info">
                  No reviews found for this product.
                </Alert>
              )}
            </TabPanel>

            {/* Classification Tab */}
            <TabPanel value={selectedTab} index={1}>
              {classificationLoading ? (
                <Box display="flex" justifyContent="center" p={4}>
                  <CircularProgress />
                </Box>
              ) : classificationData?.data ? (
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <Card>
                      <CardContent>
                        <Typography variant="h6" gutterBottom>
                          Sentiment Analysis
                        </Typography>
                        <Box mb={2}>
                          <Typography variant="body2" color="text.secondary">
                            Overall Sentiment:{" "}
                            {
                              classificationData.data.sentiment
                                ?.overall_sentiment
                            }
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Confidence:{" "}
                            {Math.round(
                              (classificationData.data.sentiment
                                ?.sentiment_confidence || 0) * 100
                            )}
                            %
                          </Typography>
                        </Box>
                        {classificationData.data.sentiment?.distribution && (
                          <Box>
                            <Typography variant="subtitle2" gutterBottom>
                              Distribution:
                            </Typography>
                            <Box display="flex" gap={1} flexWrap="wrap">
                              <Chip
                                label={`Positive: ${classificationData.data.sentiment.distribution.positive_percent}%`}
                                color="success"
                                size="small"
                              />
                              <Chip
                                label={`Neutral: ${classificationData.data.sentiment.distribution.neutral_percent}%`}
                                color="warning"
                                size="small"
                              />
                              <Chip
                                label={`Negative: ${classificationData.data.sentiment.distribution.negative_percent}%`}
                                color="error"
                                size="small"
                              />
                            </Box>
                          </Box>
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Card>
                      <CardContent>
                        <Typography variant="h6" gutterBottom>
                          Quality Insights
                        </Typography>
                        <Box mb={2}>
                          <Typography variant="body2" color="text.secondary">
                            Quality Score:{" "}
                            {classificationData.data.quality_insights
                              ?.overall_quality_score || "N/A"}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Value Perception:{" "}
                            {classificationData.data.quality_insights
                              ?.value_perception || "N/A"}
                          </Typography>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                </Grid>
              ) : (
                <Alert severity="info">
                  No classification data available for this product.
                </Alert>
              )}
            </TabPanel>

            {/* Themes Tab */}
            <TabPanel value={selectedTab} index={2}>
              {themesLoading ? (
                <Box display="flex" justifyContent="center" p={4}>
                  <CircularProgress />
                </Box>
              ) : themesData?.data?.length > 0 ? (
                <Grid container spacing={2}>
                  {themesData.data.map((theme) => (
                    <Grid item xs={12} sm={6} md={4} key={theme.id}>
                      <Card
                        sx={{
                          cursor: "pointer",
                          "&:hover": {
                            boxShadow: 4,
                          },
                        }}
                        onClick={() => handleThemeClick(theme)}
                      >
                        <CardContent>
                          <Typography variant="h6" gutterBottom>
                            {theme.name}
                          </Typography>
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            gutterBottom
                          >
                            {theme.category}
                          </Typography>
                          <Box
                            display="flex"
                            alignItems="center"
                            gap={1}
                            mb={2}
                          >
                            <Chip
                              label={`${theme.frequency} mentions`}
                              size="small"
                              color="primary"
                            />
                            <Chip
                              label={`${
                                theme.sentiment_percentages?.positive || 0
                              }% positive`}
                              size="small"
                              color="success"
                            />
                          </Box>
                          <Box display="flex" gap={1} flexWrap="wrap">
                            {theme.key_phrases
                              ?.slice(0, 3)
                              .map((phrase, index) => (
                                <Chip
                                  key={index}
                                  label={phrase}
                                  size="small"
                                  variant="outlined"
                                />
                              ))}
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Alert severity="info">
                  No themes available for this product.
                </Alert>
              )}
            </TabPanel>
          </Paper>
        </>
      )}

      {/* Theme Dialog */}
      <Dialog
        open={themeDialogOpen}
        onClose={() => setThemeDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>{selectedTheme?.name} - Theme Details</DialogTitle>
        <DialogContent>
          {selectedTheme && (
            <Box>
              <Typography variant="body1" gutterBottom>
                <strong>Category:</strong> {selectedTheme.category}
              </Typography>
              <Typography variant="body1" gutterBottom>
                <strong>Frequency:</strong> {selectedTheme.frequency} mentions
              </Typography>
              <Typography variant="body1" gutterBottom>
                <strong>Sentiment Distribution:</strong>
              </Typography>
              <Box display="flex" gap={1} mb={2}>
                <Chip
                  label={`Positive: ${
                    selectedTheme.sentiment_percentages?.positive || 0
                  }%`}
                  color="success"
                />
                <Chip
                  label={`Neutral: ${
                    selectedTheme.sentiment_percentages?.neutral || 0
                  }%`}
                  color="warning"
                />
                <Chip
                  label={`Negative: ${
                    selectedTheme.sentiment_percentages?.negative || 0
                  }%`}
                  color="error"
                />
              </Box>
              <Typography variant="body1" gutterBottom>
                <strong>Key Phrases:</strong>
              </Typography>
              <Box display="flex" gap={1} flexWrap="wrap">
                {selectedTheme.key_phrases?.map((phrase, index) => (
                  <Chip key={index} label={phrase} variant="outlined" />
                ))}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setThemeDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Translation Dialog */}
      <Dialog
        open={translationDialogOpen}
        onClose={() => setTranslationDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Translate Reviews</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Target Language</InputLabel>
            <Select
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              label="Target Language"
            >
              {languagesData?.data?.translation?.language_codes?.map((lang) => (
                <MenuItem key={lang} value={lang}>
                  {languagesData.data.translation.languages[lang]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTranslationDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleTranslate}
            variant="contained"
            disabled={translateMutation.isLoading}
          >
            {translateMutation.isLoading ? (
              <CircularProgress size={20} />
            ) : (
              "Translate"
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default ReviewSystem;


