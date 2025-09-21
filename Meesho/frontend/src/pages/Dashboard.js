import React, { useState, useEffect } from "react";
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  LinearProgress,
  Alert,
  CircularProgress,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  Dashboard as DashboardIcon,
  Reviews as ReviewsIcon,
  Analytics as AnalyticsIcon,
  Mic as MicIcon,
  Upload as UploadIcon,
  Settings as SettingsIcon,
  TrendingUp as TrendingUpIcon,
  Language as LanguageIcon,
  Star as StarIcon,
  People as PeopleIcon,
  Assessment as AssessmentIcon,
  Refresh as RefreshIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { useQuery } from "react-query";
import toast from "react-hot-toast";
import {
  getProducts,
  getLanguageStats,
  getVoiceStats,
  getAnalytics,
  checkHealth,
} from "../services/api";

const Dashboard = () => {
  const navigate = useNavigate();
  const [systemStatus, setSystemStatus] = useState("checking");

  // Health check
  const { data: healthData, isLoading: healthLoading } = useQuery(
    "health",
    checkHealth,
    {
      refetchInterval: 30000, // Check every 30 seconds
      onSuccess: () => setSystemStatus("healthy"),
      onError: () => setSystemStatus("error"),
    }
  );

  // Products data
  const {
    data: productsData,
    isLoading: productsLoading,
    refetch: refetchProducts,
  } = useQuery("products", getProducts, {
    onError: (error) => {
      toast.error("Failed to load products");
      console.error("Products error:", error);
    },
  });

  // Language stats
  const { data: languageStats, isLoading: languageLoading } = useQuery(
    "languageStats",
    getLanguageStats,
    {
      onError: (error) => {
        console.error("Language stats error:", error);
      },
    }
  );

  // Voice stats
  const { data: voiceStats, isLoading: voiceLoading } = useQuery(
    "voiceStats",
    getVoiceStats,
    {
      onError: (error) => {
        console.error("Voice stats error:", error);
      },
    }
  );

  // Analytics data
  const { data: analyticsData, isLoading: analyticsLoading } = useQuery(
    "analytics",
    getAnalytics,
    {
      onError: (error) => {
        console.error("Analytics error:", error);
      },
    }
  );

  const handleRefresh = () => {
    refetchProducts();
    toast.success("Data refreshed");
  };

  const StatCard = ({ title, value, icon, color, subtitle }) => (
    <Card sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <CardContent sx={{ flexGrow: 1 }}>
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
      </CardContent>
    </Card>
  );

  const QuickActionCard = ({ title, description, icon, color, onClick }) => (
    <Card
      sx={{
        height: "100%",
        cursor: "pointer",
        transition: "transform 0.2s",
        "&:hover": {
          transform: "translateY(-4px)",
          boxShadow: 4,
        },
      }}
      onClick={onClick}
    >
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
        <Typography variant="body2" color="text.secondary">
          {description}
        </Typography>
      </CardContent>
      <CardActions>
        <Button size="small" color={color}>
          Open
        </Button>
      </CardActions>
    </Card>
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
        <Box>
          <Typography variant="h4" component="h1" gutterBottom>
            Meesho Enhanced Review System
          </Typography>
          <Typography variant="subtitle1" color="text.secondary">
            AI-powered review analysis and management platform
          </Typography>
        </Box>
        <Box display="flex" alignItems="center" gap={2}>
          <Chip
            label={
              systemStatus === "healthy" ? "System Online" : "System Offline"
            }
            color={systemStatus === "healthy" ? "success" : "error"}
            icon={
              systemStatus === "healthy" ? (
                <TrendingUpIcon />
              ) : (
                <AssessmentIcon />
              )
            }
          />
          <Tooltip title="Refresh Data">
            <IconButton onClick={handleRefresh} disabled={productsLoading}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* System Status */}
      {systemStatus === "checking" && (
        <Alert severity="info" sx={{ mb: 3 }}>
          <Box display="flex" alignItems="center">
            <CircularProgress size={20} sx={{ mr: 2 }} />
            Checking system status...
          </Box>
        </Alert>
      )}

      {systemStatus === "error" && (
        <Alert severity="error" sx={{ mb: 3 }}>
          Unable to connect to the server. Please check if the backend is
          running.
        </Alert>
      )}

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Products"
            value={productsData?.data?.length || 0}
            icon={<AssessmentIcon />}
            color="primary"
            subtitle="Products in database"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Reviews"
            value={languageStats?.data?.total_reviews || 0}
            icon={<ReviewsIcon />}
            color="secondary"
            subtitle="Reviews analyzed"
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
            title="Voice Reviews"
            value={voiceStats?.data?.total_voice_reviews || 0}
            icon={<MicIcon />}
            color="warning"
            subtitle="Voice input processed"
          />
        </Grid>
      </Grid>

      {/* Quick Actions */}
      <Typography variant="h5" component="h2" gutterBottom sx={{ mb: 3 }}>
        Quick Actions
      </Typography>
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={4}>
          <QuickActionCard
            title="Review System"
            description="Analyze and manage product reviews with AI-powered insights"
            icon={<ReviewsIcon />}
            color="primary"
            onClick={() => navigate("/reviews")}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <QuickActionCard
            title="Analytics Dashboard"
            description="View detailed analytics and performance metrics"
            icon={<AnalyticsIcon />}
            color="secondary"
            onClick={() => navigate("/analytics")}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <QuickActionCard
            title="Voice Input"
            description="Process voice reviews in multiple Indian languages"
            icon={<MicIcon />}
            color="success"
            onClick={() => navigate("/voice")}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <QuickActionCard
            title="Data Import"
            description="Import review datasets from JSON files"
            icon={<UploadIcon />}
            color="warning"
            onClick={() => navigate("/import")}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <QuickActionCard
            title="Settings"
            description="Configure system settings and preferences"
            icon={<SettingsIcon />}
            color="info"
            onClick={() => navigate("/settings")}
          />
        </Grid>
      </Grid>

      {/* Recent Activity */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                System Status
              </Typography>
              <List>
                <ListItem>
                  <ListItemIcon>
                    <TrendingUpIcon color="success" />
                  </ListItemIcon>
                  <ListItemText
                    primary="API Server"
                    secondary={
                      systemStatus === "healthy" ? "Online" : "Offline"
                    }
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <AssessmentIcon color="primary" />
                  </ListItemIcon>
                  <ListItemText primary="Database" secondary="Connected" />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <LanguageIcon color="secondary" />
                  </ListItemIcon>
                  <ListItemText primary="AI Services" secondary="Active" />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                Language Distribution
              </Typography>
              {languageLoading ? (
                <LinearProgress />
              ) : languageStats?.data?.language_distribution?.length > 0 ? (
                <List>
                  {languageStats.data.language_distribution
                    .slice(0, 5)
                    .map((lang, index) => (
                      <ListItem key={index}>
                        <ListItemText
                          primary={lang.language}
                          secondary={`${lang.count} reviews`}
                        />
                      </ListItem>
                    ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No language data available
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Dashboard;


