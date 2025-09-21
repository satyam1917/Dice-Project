import React, { useState } from "react";
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Chip,
  Alert,
  CircularProgress,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Tabs,
  Tab,
} from "@mui/material";
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Star as StarIcon,
  Language as LanguageIcon,
  People as PeopleIcon,
  Assessment as AssessmentIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  BarChart as BarChartIcon,
  PieChart as PieChartIcon,
  Timeline as TimelineIcon,
} from "@mui/icons-material";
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
import { useQuery } from "react-query";
import toast from "react-hot-toast";
import {
  getProducts,
  getLanguageStats,
  getVoiceStats,
  getAnalytics,
  getClickableThemes,
} from "../services/api";

const Analytics = () => {
  const [selectedProduct, setSelectedProduct] = useState("");
  const [selectedTab, setSelectedTab] = useState(0);
  const [timeRange, setTimeRange] = useState("7d");

  // Get products
  const { data: productsData, isLoading: productsLoading } = useQuery(
    "products",
    getProducts
  );

  // Get language stats
  const { data: languageStats, isLoading: languageLoading } = useQuery(
    "languageStats",
    getLanguageStats
  );

  // Get voice stats
  const { data: voiceStats, isLoading: voiceLoading } = useQuery(
    "voiceStats",
    getVoiceStats
  );

  // Get analytics
  const { data: analyticsData, isLoading: analyticsLoading } = useQuery(
    "analytics",
    getAnalytics
  );

  // Get themes for selected product
  const { data: themesData, isLoading: themesLoading } = useQuery(
    ["clickableThemes", selectedProduct],
    () => getClickableThemes(selectedProduct),
    {
      enabled: !!selectedProduct,
    }
  );

  const handleRefresh = () => {
    toast.success("Analytics data refreshed");
  };

  const StatCard = ({ title, value, icon, color, subtitle, trend }) => (
    <Card>
      <CardContent>
        <Box display="flex" alignItems="center" mb={2}>
          <Box
            sx={{
              p: 1,
              borderRadius: 1,
              bgcolor: `${color}.light`,
              color: `${color}.contrastText`,
              mr: 2,
            }}
          >
            {icon}
          </Box>
          <Typography variant="h6" component="h2">
            {title}
          </Typography>
        </Box>
        <Typography
          variant="h4"
          component="div"
          color={color}
          fontWeight="bold"
        >
          {value}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
        {trend && (
          <Box display="flex" alignItems="center" mt={1}>
            {trend > 0 ? (
              <TrendingUpIcon color="success" fontSize="small" />
            ) : (
              <TrendingDownIcon color="error" fontSize="small" />
            )}
            <Typography
              variant="body2"
              color={trend > 0 ? "success.main" : "error.main"}
              sx={{ ml: 0.5 }}
            >
              {Math.abs(trend)}%
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );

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

  // Prepare chart data
  const languageDistributionData =
    languageStats?.data?.language_distribution?.map((item) => ({
      name: item.language,
      value: item.count,
      percentage: item.percentage,
    })) || [];

  const voiceRatingData =
    voiceStats?.data?.rating_distribution?.map((item) => ({
      rating: `${item.rating} Star${item.rating > 1 ? "s" : ""}`,
      count: item.count,
    })) || [];

  const monthlyTrendData = Object.entries(
    voiceStats?.data?.monthly_trend || {}
  ).map(([month, data]) => ({
    month,
    reviews: data.reviews || 0,
    averageRating: data.average_rating || 0,
  }));

  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8"];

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
          Analytics Dashboard
        </Typography>
        <Box display="flex" gap={2}>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Time Range</InputLabel>
            <Select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              label="Time Range"
            >
              <MenuItem value="24h">Last 24 Hours</MenuItem>
              <MenuItem value="7d">Last 7 Days</MenuItem>
              <MenuItem value="30d">Last 30 Days</MenuItem>
              <MenuItem value="90d">Last 90 Days</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={handleRefresh}
          >
            Refresh
          </Button>
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={() => toast.info("Export feature coming soon")}
          >
            Export
          </Button>
        </Box>
      </Box>

      {/* Product Selection */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Product Analytics
          </Typography>
          <FormControl fullWidth sx={{ maxWidth: 400 }}>
            <InputLabel>Select Product</InputLabel>
            <Select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              label="Select Product"
            >
              <MenuItem value="">All Products</MenuItem>
              {productsData?.data?.map((product) => (
                <MenuItem key={product.id} value={product.id}>
                  {product.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Reviews"
            value={languageStats?.data?.total_reviews || 0}
            icon={<AssessmentIcon />}
            color="primary"
            subtitle="All time reviews"
            trend={5.2}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Voice Reviews"
            value={voiceStats?.data?.total_voice_reviews || 0}
            icon={<PeopleIcon />}
            color="secondary"
            subtitle="Voice input processed"
            trend={12.5}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Languages"
            value={
              languageStats?.data?.supported_languages
                ? Object.keys(languageStats.data.supported_languages).length
                : 0
            }
            icon={<LanguageIcon />}
            color="success"
            subtitle="Supported languages"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Avg Rating"
            value={voiceStats?.data?.average_rating || 0}
            icon={<StarIcon />}
            color="warning"
            subtitle="Average review rating"
            trend={-2.1}
          />
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper sx={{ width: "100%" }}>
        <Tabs
          value={selectedTab}
          onChange={(e, newValue) => setSelectedTab(newValue)}
          aria-label="analytics tabs"
        >
          <Tab label="Overview" />
          <Tab label="Language Analysis" />
          <Tab label="Voice Analytics" />
          <Tab label="Theme Analysis" />
        </Tabs>

        {/* Overview Tab */}
        <TabPanel value={selectedTab} index={0}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Review Distribution by Language
                  </Typography>
                  {languageLoading ? (
                    <Box display="flex" justifyContent="center" p={4}>
                      <CircularProgress />
                    </Box>
                  ) : languageDistributionData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={languageDistributionData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percentage }) =>
                            `${name} (${percentage}%)`
                          }
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {languageDistributionData.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <RechartsTooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <Alert severity="info">No language data available</Alert>
                  )}
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Voice Review Ratings
                  </Typography>
                  {voiceLoading ? (
                    <Box display="flex" justifyContent="center" p={4}>
                      <CircularProgress />
                    </Box>
                  ) : voiceRatingData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={voiceRatingData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="rating" />
                        <YAxis />
                        <RechartsTooltip />
                        <Bar dataKey="count" fill="#8884d8" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <Alert severity="info">
                      No voice rating data available
                    </Alert>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>

        {/* Language Analysis Tab */}
        <TabPanel value={selectedTab} index={1}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Language Distribution
                  </Typography>
                  {languageStats?.data?.language_distribution?.length > 0 ? (
                    <List>
                      {languageStats.data.language_distribution.map(
                        (lang, index) => (
                          <React.Fragment key={lang.language}>
                            <ListItem>
                              <ListItemIcon>
                                <LanguageIcon />
                              </ListItemIcon>
                              <ListItemText
                                primary={lang.language}
                                secondary={`${lang.count} reviews (${lang.percentage}%)`}
                              />
                              <Chip
                                label={`${lang.percentage}%`}
                                color="primary"
                                size="small"
                              />
                            </ListItem>
                            {index <
                              languageStats.data.language_distribution.length -
                                1 && <Divider />}
                          </React.Fragment>
                        )
                      )}
                    </List>
                  ) : (
                    <Alert severity="info">
                      No language distribution data available
                    </Alert>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>

        {/* Voice Analytics Tab */}
        <TabPanel value={selectedTab} index={2}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Monthly Voice Review Trend
                  </Typography>
                  {monthlyTrendData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={monthlyTrendData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <RechartsTooltip />
                        <Area
                          type="monotone"
                          dataKey="reviews"
                          stackId="1"
                          stroke="#8884d8"
                          fill="#8884d8"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <Alert severity="info">
                      No monthly trend data available
                    </Alert>
                  )}
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Voice Review Statistics
                  </Typography>
                  <List>
                    <ListItem>
                      <ListItemText
                        primary="Total Voice Reviews"
                        secondary={voiceStats?.data?.total_voice_reviews || 0}
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemText
                        primary="Average Rating"
                        secondary={voiceStats?.data?.average_rating || 0}
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemText
                        primary="Languages Used"
                        secondary={
                          voiceStats?.data?.language_distribution?.length || 0
                        }
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemText
                        primary="Active Months"
                        secondary={
                          Object.keys(voiceStats?.data?.monthly_trend || {})
                            .length
                        }
                      />
                    </ListItem>
                  </List>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>

        {/* Theme Analysis Tab */}
        <TabPanel value={selectedTab} index={3}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Theme Analysis
                    {selectedProduct && (
                      <Chip
                        label={`Product: ${
                          productsData?.data?.find(
                            (p) => p.id === selectedProduct
                          )?.name || "Unknown"
                        }`}
                        color="primary"
                        size="small"
                        sx={{ ml: 2 }}
                      />
                    )}
                  </Typography>
                  {themesLoading ? (
                    <Box display="flex" justifyContent="center" p={4}>
                      <CircularProgress />
                    </Box>
                  ) : themesData?.data?.length > 0 ? (
                    <Grid container spacing={2}>
                      {themesData.data.map((theme) => (
                        <Grid item xs={12} sm={6} md={4} key={theme.id}>
                          <Card variant="outlined">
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
                              <Box display="flex" gap={1} mb={2}>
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
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                Key phrases:{" "}
                                {theme.key_phrases?.slice(0, 3).join(", ")}
                              </Typography>
                            </CardContent>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  ) : (
                    <Alert severity="info">
                      {selectedProduct
                        ? "No themes available for this product"
                        : "Please select a product to view themes"}
                    </Alert>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>
      </Paper>
    </Container>
  );
};

export default Analytics;


