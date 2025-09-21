import React, { useState, useEffect } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  LinearProgress,
  IconButton,
  Tooltip,
  Badge,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Slider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Alert,
  CircularProgress,
} from "@mui/material";
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  SentimentSatisfied as SentimentSatisfiedIcon,
  SentimentDissatisfied as SentimentDissatisfiedIcon,
  SentimentNeutral as SentimentNeutralIcon,
  ExpandMore as ExpandMoreIcon,
  FilterList as FilterIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  Share as ShareIcon,
  Star as StarIcon,
  StarBorder as StarBorderIcon,
  ThumbUp as ThumbUpIcon,
  ThumbDown as ThumbDownIcon,
  Comment as CommentIcon,
  Category as CategoryIcon,
  Analytics as AnalyticsIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
} from "@mui/icons-material";
import { styled } from "@mui/material/styles";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart,
} from "recharts";

// Styled components
const StyledCard = styled(Card)(({ theme, sentiment }) => ({
  cursor: "pointer",
  transition: "all 0.3s ease-in-out",
  border: `2px solid ${
    sentiment === "positive"
      ? theme.palette.success.main
      : sentiment === "negative"
      ? theme.palette.error.main
      : theme.palette.grey[300]
  }`,
  "&:hover": {
    transform: "translateY(-4px)",
    boxShadow: theme.shadows[8],
    borderColor:
      sentiment === "positive"
        ? theme.palette.success.dark
        : sentiment === "negative"
        ? theme.palette.error.dark
        : theme.palette.grey[500],
  },
}));

const SentimentBar = styled(Box)(({ theme, sentiment, percentage }) => ({
  height: 8,
  borderRadius: 4,
  backgroundColor:
    sentiment === "positive"
      ? theme.palette.success.main
      : sentiment === "negative"
      ? theme.palette.error.main
      : theme.palette.grey[400],
  width: `${percentage}%`,
  transition: "width 0.3s ease-in-out",
}));

const ThemeChip = styled(Chip)(({ theme, sentiment, size = "medium" }) => ({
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
  fontSize: size === "small" ? "0.75rem" : "0.875rem",
}));

const AnalyticsCard = styled(Card)(({ theme }) => ({
  height: "100%",
  display: "flex",
  flexDirection: "column",
}));

// Main Theme Analytics Component
const ThemeAnalytics = ({ productId, productName }) => {
  // State management
  const [themes, setThemes] = useState([]);
  const [filteredThemes, setFilteredThemes] = useState([]);
  const [selectedTheme, setSelectedTheme] = useState(null);
  const [themeReviews, setThemeReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Filter states
  const [filters, setFilters] = useState({
    category: "all",
    sentiment: "all",
    minFrequency: 5,
    sortBy: "frequency",
    sortOrder: "desc",
  });

  // View states
  const [viewMode, setViewMode] = useState("grid"); // grid, list, chart
  const [selectedThemes, setSelectedThemes] = useState([]);
  const [comparisonMode, setComparisonMode] = useState(false);

  // Dialog states
  const [themeDialogOpen, setThemeDialogOpen] = useState(false);
  const [comparisonDialogOpen, setComparisonDialogOpen] = useState(false);

  // API base URL
  const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:3000/api";

  // Load themes on component mount
  useEffect(() => {
    if (productId) {
      loadThemes();
    }
  }, [productId]);

  // Apply filters when themes or filters change
  useEffect(() => {
    applyFilters();
  }, [themes, filters]);

  // Load themes from API
  const loadThemes = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${API_BASE}/enhanced-reviews/themes/${productId}/clickable`
      );
      const data = await response.json();

      if (data.success) {
        setThemes(data.data);
      } else {
        setError("Failed to load themes");
      }
    } catch (err) {
      setError("Error loading themes");
      console.error("Error loading themes:", err);
    } finally {
      setLoading(false);
    }
  };

  // Apply filters to themes
  const applyFilters = () => {
    let filtered = [...themes];

    // Filter by category
    if (filters.category !== "all") {
      filtered = filtered.filter(
        (theme) => theme.category === filters.category
      );
    }

    // Filter by sentiment
    if (filters.sentiment !== "all") {
      filtered = filtered.filter((theme) => {
        const sentiment =
          theme.sentiment_score > 0.1
            ? "positive"
            : theme.sentiment_score < -0.1
            ? "negative"
            : "neutral";
        return sentiment === filters.sentiment;
      });
    }

    // Filter by minimum frequency
    filtered = filtered.filter(
      (theme) => theme.frequency >= filters.minFrequency
    );

    // Sort themes
    filtered.sort((a, b) => {
      let aValue, bValue;

      switch (filters.sortBy) {
        case "frequency":
          aValue = a.frequency;
          bValue = b.frequency;
          break;
        case "sentiment":
          aValue = a.sentiment_score;
          bValue = b.sentiment_score;
          break;
        case "impact":
          aValue = a.impact_score;
          bValue = b.impact_score;
          break;
        case "name":
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        default:
          aValue = a.frequency;
          bValue = b.frequency;
      }

      if (filters.sortOrder === "asc") {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    setFilteredThemes(filtered);
  };

  // Handle theme click
  const handleThemeClick = async (theme) => {
    setSelectedTheme(theme);
    setThemeDialogOpen(true);

    // Load reviews for this theme
    await loadThemeReviews(theme.id);
  };

  // Load reviews for a specific theme
  const loadThemeReviews = async (themeId) => {
    try {
      const response = await fetch(
        `${API_BASE}/reviews/product/${productId}?theme_id=${themeId}`
      );
      const data = await response.json();

      if (data.success) {
        setThemeReviews(data.data);
      }
    } catch (err) {
      console.error("Error loading theme reviews:", err);
    }
  };

  // Handle filter change
  const handleFilterChange = (filterType, value) => {
    setFilters((prev) => ({
      ...prev,
      [filterType]: value,
    }));
  };

  // Toggle theme selection for comparison
  const toggleThemeSelection = (themeId) => {
    setSelectedThemes((prev) => {
      if (prev.includes(themeId)) {
        return prev.filter((id) => id !== themeId);
      } else {
        return [...prev, themeId];
      }
    });
  };

  // Get sentiment color
  const getSentimentColor = (sentimentScore) => {
    if (sentimentScore > 0.1) return "success";
    if (sentimentScore < -0.1) return "error";
    return "default";
  };

  // Get sentiment icon
  const getSentimentIcon = (sentimentScore) => {
    if (sentimentScore > 0.1) return <SentimentSatisfiedIcon />;
    if (sentimentScore < -0.1) return <SentimentDissatisfiedIcon />;
    return <SentimentNeutralIcon />;
  };

  // Render theme card
  const renderThemeCard = (theme) => {
    const sentiment =
      theme.sentiment_score > 0.1
        ? "positive"
        : theme.sentiment_score < -0.1
        ? "negative"
        : "neutral";

    return (
      <StyledCard
        key={theme.id}
        sentiment={sentiment}
        onClick={() => handleThemeClick(theme)}
        sx={{ mb: 2 }}
      >
        <CardContent>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="flex-start"
            mb={2}
          >
            <Box>
              <Typography variant="h6" gutterBottom>
                {theme.name}
              </Typography>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Chip
                  size="small"
                  label={theme.category}
                  icon={<CategoryIcon />}
                  variant="outlined"
                />
                <Chip
                  size="small"
                  label={`${theme.frequency} mentions`}
                  color="primary"
                  variant="outlined"
                />
                {theme.is_trending && (
                  <Chip
                    size="small"
                    label="Trending"
                    icon={<TrendingUpIcon />}
                    color="success"
                  />
                )}
                {theme.needs_attention && (
                  <Chip
                    size="small"
                    label="Needs Attention"
                    icon={<WarningIcon />}
                    color="warning"
                  />
                )}
              </Box>
            </Box>
            <Box textAlign="right">
              <Typography
                variant="h4"
                color={`${getSentimentColor(theme.sentiment_score)}.main`}
              >
                {Math.round(theme.sentiment_score * 100)}%
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Sentiment Score
              </Typography>
            </Box>
          </Box>

          {/* Sentiment Distribution */}
          <Box mb={2}>
            <Typography variant="subtitle2" gutterBottom>
              Sentiment Distribution
            </Typography>
            <Box display="flex" gap={1} mb={1}>
              <Box flex={1}>
                <Box display="flex" justifyContent="space-between" mb={0.5}>
                  <Typography variant="caption">Positive</Typography>
                  <Typography variant="caption">
                    {theme.sentiment_percentages.positive}%
                  </Typography>
                </Box>
                <SentimentBar
                  sentiment="positive"
                  percentage={theme.sentiment_percentages.positive}
                />
              </Box>
              <Box flex={1}>
                <Box display="flex" justifyContent="space-between" mb={0.5}>
                  <Typography variant="caption">Neutral</Typography>
                  <Typography variant="caption">
                    {theme.sentiment_percentages.neutral}%
                  </Typography>
                </Box>
                <SentimentBar
                  sentiment="neutral"
                  percentage={theme.sentiment_percentages.neutral}
                />
              </Box>
              <Box flex={1}>
                <Box display="flex" justifyContent="space-between" mb={0.5}>
                  <Typography variant="caption">Negative</Typography>
                  <Typography variant="caption">
                    {theme.sentiment_percentages.negative}%
                  </Typography>
                </Box>
                <SentimentBar
                  sentiment="negative"
                  percentage={theme.sentiment_percentages.negative}
                />
              </Box>
            </Box>
          </Box>

          {/* Key Phrases */}
          {theme.key_phrases && theme.key_phrases.length > 0 && (
            <Box mb={2}>
              <Typography variant="subtitle2" gutterBottom>
                Key Phrases
              </Typography>
              <Box display="flex" flexWrap="wrap" gap={0.5}>
                {theme.key_phrases.slice(0, 5).map((phrase, index) => (
                  <ThemeChip
                    key={index}
                    label={phrase}
                    size="small"
                    variant="outlined"
                  />
                ))}
                {theme.key_phrases.length > 5 && (
                  <ThemeChip
                    label={`+${theme.key_phrases.length - 5} more`}
                    size="small"
                    variant="outlined"
                    color="default"
                  />
                )}
              </Box>
            </Box>
          )}

          {/* Business Impact */}
          {theme.business_impact && (
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Business Impact
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {theme.business_impact}
              </Typography>
            </Box>
          )}
        </CardContent>
      </StyledCard>
    );
  };

  // Render theme list item
  const renderThemeListItem = (theme) => {
    const sentiment =
      theme.sentiment_score > 0.1
        ? "positive"
        : theme.sentiment_score < -0.1
        ? "negative"
        : "neutral";

    return (
      <ListItem
        key={theme.id}
        button
        onClick={() => handleThemeClick(theme)}
        sx={{
          border: `1px solid ${
            sentiment === "positive"
              ? "success.main"
              : sentiment === "negative"
              ? "error.main"
              : "grey.300"
          }`,
          borderRadius: 1,
          mb: 1,
          "&:hover": {
            bgcolor: "action.hover",
          },
        }}
      >
        <ListItemIcon>{getSentimentIcon(theme.sentiment_score)}</ListItemIcon>
        <ListItemText
          primary={
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
            >
              <Typography variant="subtitle1">{theme.name}</Typography>
              <Box display="flex" gap={1} alignItems="center">
                <Chip size="small" label={theme.category} variant="outlined" />
                <Chip
                  size="small"
                  label={`${theme.frequency} mentions`}
                  color="primary"
                />
                <Typography
                  variant="h6"
                  color={`${getSentimentColor(theme.sentiment_score)}.main`}
                >
                  {Math.round(theme.sentiment_score * 100)}%
                </Typography>
              </Box>
            </Box>
          }
          secondary={
            <Box>
              <Typography variant="body2" color="text.secondary" paragraph>
                {theme.business_impact}
              </Typography>
              <Box display="flex" gap={1} flexWrap="wrap">
                {theme.key_phrases?.slice(0, 3).map((phrase, index) => (
                  <ThemeChip
                    key={index}
                    label={phrase}
                    size="small"
                    variant="outlined"
                  />
                ))}
              </Box>
            </Box>
          }
        />
      </ListItem>
    );
  };

  // Render charts
  const renderCharts = () => {
    const chartData = filteredThemes.map((theme) => ({
      name: theme.name,
      frequency: theme.frequency,
      positive: theme.sentiment_distribution.positive,
      negative: theme.sentiment_distribution.negative,
      neutral: theme.sentiment_distribution.neutral,
      sentimentScore: theme.sentiment_score,
      impactScore: theme.impact_score,
    }));

    return (
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <AnalyticsCard>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Theme Frequency
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData.slice(0, 10)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="name"
                    angle={-45}
                    textAnchor="end"
                    height={100}
                  />
                  <YAxis />
                  <RechartsTooltip />
                  <Legend />
                  <Bar dataKey="frequency" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </AnalyticsCard>
        </Grid>

        <Grid item xs={12} md={6}>
          <AnalyticsCard>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Sentiment Distribution
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData.slice(0, 10)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="name"
                    angle={-45}
                    textAnchor="end"
                    height={100}
                  />
                  <YAxis />
                  <RechartsTooltip />
                  <Legend />
                  <Bar dataKey="positive" stackId="a" fill="#4caf50" />
                  <Bar dataKey="neutral" stackId="a" fill="#ff9800" />
                  <Bar dataKey="negative" stackId="a" fill="#f44336" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </AnalyticsCard>
        </Grid>

        <Grid item xs={12}>
          <AnalyticsCard>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Sentiment Score Trend
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="name"
                    angle={-45}
                    textAnchor="end"
                    height={100}
                  />
                  <YAxis />
                  <RechartsTooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="sentimentScore"
                    stroke="#8884d8"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="impactScore"
                    stroke="#82ca9d"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </AnalyticsCard>
        </Grid>
      </Grid>
    );
  };

  // Render filters
  const renderFilters = () => (
    <Paper sx={{ p: 2, mb: 3 }}>
      <Typography variant="h6" gutterBottom>
        Filters & Controls
      </Typography>
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={12} sm={6} md={2}>
          <FormControl fullWidth size="small">
            <InputLabel>Category</InputLabel>
            <Select
              value={filters.category}
              onChange={(e) => handleFilterChange("category", e.target.value)}
            >
              <MenuItem value="all">All Categories</MenuItem>
              <MenuItem value="quality">Quality</MenuItem>
              <MenuItem value="delivery">Delivery</MenuItem>
              <MenuItem value="price">Price</MenuItem>
              <MenuItem value="service">Service</MenuItem>
              <MenuItem value="features">Features</MenuItem>
            </Select>
          </FormControl>
        </Grid>

        <Grid item xs={12} sm={6} md={2}>
          <FormControl fullWidth size="small">
            <InputLabel>Sentiment</InputLabel>
            <Select
              value={filters.sentiment}
              onChange={(e) => handleFilterChange("sentiment", e.target.value)}
            >
              <MenuItem value="all">All Sentiments</MenuItem>
              <MenuItem value="positive">Positive</MenuItem>
              <MenuItem value="neutral">Neutral</MenuItem>
              <MenuItem value="negative">Negative</MenuItem>
            </Select>
          </FormControl>
        </Grid>

        <Grid item xs={12} sm={6} md={2}>
          <FormControl fullWidth size="small">
            <InputLabel>Sort By</InputLabel>
            <Select
              value={filters.sortBy}
              onChange={(e) => handleFilterChange("sortBy", e.target.value)}
            >
              <MenuItem value="frequency">Frequency</MenuItem>
              <MenuItem value="sentiment">Sentiment</MenuItem>
              <MenuItem value="impact">Impact</MenuItem>
              <MenuItem value="name">Name</MenuItem>
            </Select>
          </FormControl>
        </Grid>

        <Grid item xs={12} sm={6} md={2}>
          <FormControl fullWidth size="small">
            <InputLabel>Order</InputLabel>
            <Select
              value={filters.sortOrder}
              onChange={(e) => handleFilterChange("sortOrder", e.target.value)}
            >
              <MenuItem value="desc">Descending</MenuItem>
              <MenuItem value="asc">Ascending</MenuItem>
            </Select>
          </FormControl>
        </Grid>

        <Grid item xs={12} sm={6} md={2}>
          <Box>
            <Typography variant="body2" gutterBottom>
              Min Frequency: {filters.minFrequency}
            </Typography>
            <Slider
              value={filters.minFrequency}
              onChange={(e, value) => handleFilterChange("minFrequency", value)}
              min={1}
              max={50}
              step={1}
              marks
              valueLabelDisplay="auto"
            />
          </Box>
        </Grid>

        <Grid item xs={12} sm={6} md={2}>
          <ToggleButtonGroup
            value={viewMode}
            exclusive
            onChange={(e, newMode) => newMode && setViewMode(newMode)}
            size="small"
          >
            <ToggleButton value="grid">Grid</ToggleButton>
            <ToggleButton value="list">List</ToggleButton>
            <ToggleButton value="chart">Chart</ToggleButton>
          </ToggleButtonGroup>
        </Grid>
      </Grid>
    </Paper>
  );

  // Render theme dialog
  const renderThemeDialog = () => (
    <Dialog
      open={themeDialogOpen}
      onClose={() => setThemeDialogOpen(false)}
      maxWidth="lg"
      fullWidth
    >
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h5">
            {selectedTheme?.name} - Detailed Analysis
          </Typography>
          <Box display="flex" gap={1}>
            <IconButton onClick={() => {}}>
              <DownloadIcon />
            </IconButton>
            <IconButton onClick={() => {}}>
              <ShareIcon />
            </IconButton>
          </Box>
        </Box>
      </DialogTitle>
      <DialogContent>
        {selectedTheme && (
          <Box>
            {/* Theme Overview */}
            <Grid container spacing={3} mb={3}>
              <Grid item xs={12} md={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Sentiment Distribution
                    </Typography>
                    <Box display="flex" gap={2} mb={2}>
                      <Box textAlign="center" flex={1}>
                        <Typography variant="h3" color="success.main">
                          {selectedTheme.sentiment_distribution.positive}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Positive
                        </Typography>
                      </Box>
                      <Box textAlign="center" flex={1}>
                        <Typography variant="h3" color="grey.500">
                          {selectedTheme.sentiment_distribution.neutral}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Neutral
                        </Typography>
                      </Box>
                      <Box textAlign="center" flex={1}>
                        <Typography variant="h3" color="error.main">
                          {selectedTheme.sentiment_distribution.negative}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Negative
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Key Metrics
                    </Typography>
                    <List dense>
                      <ListItem>
                        <ListItemText
                          primary="Frequency"
                          secondary={`${selectedTheme.frequency} mentions (${selectedTheme.frequency_percent}%)`}
                        />
                      </ListItem>
                      <ListItem>
                        <ListItemText
                          primary="Sentiment Score"
                          secondary={`${Math.round(
                            selectedTheme.sentiment_score * 100
                          )}%`}
                        />
                      </ListItem>
                      <ListItem>
                        <ListItemText
                          primary="Impact Score"
                          secondary={`${Math.round(
                            selectedTheme.impact_score * 100
                          )}%`}
                        />
                      </ListItem>
                      <ListItem>
                        <ListItemText
                          primary="Category"
                          secondary={selectedTheme.category}
                        />
                      </ListItem>
                    </List>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            {/* Key Phrases */}
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Key Phrases
                </Typography>
                <Box display="flex" flexWrap="wrap" gap={1}>
                  {selectedTheme.key_phrases?.map((phrase, index) => (
                    <ThemeChip
                      key={index}
                      label={phrase}
                      size="small"
                      variant="outlined"
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>

            {/* Business Impact */}
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Business Impact
                </Typography>
                <Typography variant="body1" paragraph>
                  {selectedTheme.business_impact}
                </Typography>
              </CardContent>
            </Card>

            {/* Related Reviews */}
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Related Reviews ({themeReviews.length})
                </Typography>
                <List>
                  {themeReviews.slice(0, 5).map((review, index) => (
                    <ListItem key={index}>
                      <ListItemIcon>
                        {getSentimentIcon(
                          review.ai_sentiment === "positive"
                            ? 0.5
                            : review.ai_sentiment === "negative"
                            ? -0.5
                            : 0
                        )}
                      </ListItemIcon>
                      <ListItemText
                        primary={review.title || "No title"}
                        secondary={
                          <Box>
                            <Typography variant="body2" noWrap>
                              {review.text}
                            </Typography>
                            <Box display="flex" gap={1} mt={1}>
                              <Chip
                                size="small"
                                label={`${review.rating} stars`}
                              />
                              <Chip size="small" label={review.ai_sentiment} />
                              <Chip size="small" label={review.language} />
                            </Box>
                          </Box>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setThemeDialogOpen(false)}>Close</Button>
        <Button variant="contained" onClick={() => {}}>
          Export Analysis
        </Button>
      </DialogActions>
    </Dialog>
  );

  // Main render
  return (
    <Box>
      {/* Header */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
      >
        <Typography variant="h4">Theme Analytics</Typography>
        <Box display="flex" gap={1}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadThemes}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={() => {}}
          >
            Export
          </Button>
        </Box>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Filters */}
      {renderFilters()}

      {/* Loading */}
      {loading && (
        <Box display="flex" justifyContent="center" py={4}>
          <CircularProgress />
        </Box>
      )}

      {/* Content */}
      {!loading && (
        <>
          {viewMode === "grid" && (
            <Grid container spacing={2}>
              {filteredThemes.map((theme) => (
                <Grid item xs={12} sm={6} md={4} key={theme.id}>
                  {renderThemeCard(theme)}
                </Grid>
              ))}
            </Grid>
          )}

          {viewMode === "list" && (
            <List>
              {filteredThemes.map((theme) => renderThemeListItem(theme))}
            </List>
          )}

          {viewMode === "chart" && renderCharts()}

          {filteredThemes.length === 0 && !loading && (
            <Box textAlign="center" py={4}>
              <Typography variant="h6" color="text.secondary">
                No themes found matching your criteria
              </Typography>
              <Button
                variant="outlined"
                onClick={() =>
                  setFilters({
                    category: "all",
                    sentiment: "all",
                    minFrequency: 1,
                    sortBy: "frequency",
                    sortOrder: "desc",
                  })
                }
                sx={{ mt: 2 }}
              >
                Clear Filters
              </Button>
            </Box>
          )}
        </>
      )}

      {/* Theme Dialog */}
      {renderThemeDialog()}
    </Box>
  );
};

export default ThemeAnalytics;
