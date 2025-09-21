import React, { useState } from "react";
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  TextField,
  Button,
  Switch,
  FormControlLabel,
  Divider,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  Paper,
  Tabs,
  Tab,
} from "@mui/material";
import {
  Settings as SettingsIcon,
  Language as LanguageIcon,
  Mic as MicIcon,
  Upload as UploadIcon,
  Security as SecurityIcon,
  Notifications as NotificationsIcon,
  Save as SaveIcon,
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
} from "@mui/icons-material";
import { useQuery } from "react-query";
import toast from "react-hot-toast";
import {
  getSupportedLanguages,
  getVoiceFormats,
  checkHealth,
} from "../services/api";

const Settings = () => {
  const [selectedTab, setSelectedTab] = useState(0);
  const [settings, setSettings] = useState({
    // General Settings
    defaultLanguage: "en",
    autoTranslate: true,
    showNotifications: true,

    // Voice Settings
    voiceLanguage: "auto",
    voiceQuality: "high",
    autoProcessVoice: true,

    // Import Settings
    autoCreateProducts: true,
    triggerAIAnalysis: true,
    translateOnImport: false,

    // Display Settings
    itemsPerPage: 20,
    showSentimentIcons: true,
    showLanguageFlags: true,
  });

  // Get supported languages
  const { data: languagesData } = useQuery(
    "supportedLanguages",
    getSupportedLanguages
  );

  // Get voice formats
  const { data: formatsData } = useQuery("voiceFormats", getVoiceFormats);

  // Health check
  const { data: healthData } = useQuery("health", checkHealth);

  const handleSettingChange = (key, value) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSave = () => {
    // In a real app, this would save to backend
    localStorage.setItem("meesho-settings", JSON.stringify(settings));
    toast.success("Settings saved successfully");
  };

  const handleReset = () => {
    setSettings({
      defaultLanguage: "en",
      autoTranslate: true,
      showNotifications: true,
      voiceLanguage: "auto",
      voiceQuality: "high",
      autoProcessVoice: true,
      autoCreateProducts: true,
      triggerAIAnalysis: true,
      translateOnImport: false,
      itemsPerPage: 20,
      showSentimentIcons: true,
      showLanguageFlags: true,
    });
    toast.info("Settings reset to defaults");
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

  const SystemStatusCard = () => (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          System Status
        </Typography>
        <List>
          <ListItem>
            <ListItemIcon>
              {healthData ? (
                <CheckCircleIcon color="success" />
              ) : (
                <ErrorIcon color="error" />
              )}
            </ListItemIcon>
            <ListItemText
              primary="API Server"
              secondary={healthData ? "Online" : "Offline"}
            />
          </ListItem>
          <ListItem>
            <ListItemIcon>
              <CheckCircleIcon color="success" />
            </ListItemIcon>
            <ListItemText primary="Database" secondary="Connected" />
          </ListItem>
          <ListItem>
            <ListItemIcon>
              <CheckCircleIcon color="success" />
            </ListItemIcon>
            <ListItemText primary="AI Services" secondary="Active" />
          </ListItem>
        </List>
      </CardContent>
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
        <Typography variant="h4" component="h1">
          Settings
        </Typography>
        <Box display="flex" gap={2}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={handleReset}
          >
            Reset
          </Button>
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={handleSave}
          >
            Save Settings
          </Button>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* Settings Tabs */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ width: "100%" }}>
            <Tabs
              value={selectedTab}
              onChange={(e, newValue) => setSelectedTab(newValue)}
              aria-label="settings tabs"
            >
              <Tab label="General" />
              <Tab label="Voice" />
              <Tab label="Import" />
              <Tab label="Display" />
            </Tabs>

            {/* General Settings */}
            <TabPanel value={selectedTab} index={0}>
              <Typography variant="h6" gutterBottom>
                General Settings
              </Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    select
                    label="Default Language"
                    value={settings.defaultLanguage}
                    onChange={(e) =>
                      handleSettingChange("defaultLanguage", e.target.value)
                    }
                    SelectProps={{
                      native: true,
                    }}
                    helperText="Default language for new reviews"
                  >
                    {languagesData?.data?.translation?.language_codes?.map(
                      (lang) => (
                        <option key={lang} value={lang}>
                          {languagesData.data.translation.languages[lang]}
                        </option>
                      )
                    )}
                  </TextField>
                </Grid>

                <Grid item xs={12} md={6}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.autoTranslate}
                        onChange={(e) =>
                          handleSettingChange("autoTranslate", e.target.checked)
                        }
                      />
                    }
                    label="Auto-translate reviews"
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.showNotifications}
                        onChange={(e) =>
                          handleSettingChange(
                            "showNotifications",
                            e.target.checked
                          )
                        }
                      />
                    }
                    label="Show notifications"
                  />
                </Grid>
              </Grid>
            </TabPanel>

            {/* Voice Settings */}
            <TabPanel value={selectedTab} index={1}>
              <Typography variant="h6" gutterBottom>
                Voice Input Settings
              </Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    select
                    label="Voice Language"
                    value={settings.voiceLanguage}
                    onChange={(e) =>
                      handleSettingChange("voiceLanguage", e.target.value)
                    }
                    SelectProps={{
                      native: true,
                    }}
                    helperText="Default language for voice input"
                  >
                    <option value="auto">Auto Detect</option>
                    {languagesData?.data?.voice_input?.language_codes?.map(
                      (lang) => (
                        <option key={lang} value={lang}>
                          {languagesData.data.voice_input.languages[lang]}
                        </option>
                      )
                    )}
                  </TextField>
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    select
                    label="Voice Quality"
                    value={settings.voiceQuality}
                    onChange={(e) =>
                      handleSettingChange("voiceQuality", e.target.value)
                    }
                    SelectProps={{
                      native: true,
                    }}
                    helperText="Audio quality for voice processing"
                  >
                    <option value="low">Low (Faster)</option>
                    <option value="medium">Medium</option>
                    <option value="high">High (Better Quality)</option>
                  </TextField>
                </Grid>

                <Grid item xs={12} md={6}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.autoProcessVoice}
                        onChange={(e) =>
                          handleSettingChange(
                            "autoProcessVoice",
                            e.target.checked
                          )
                        }
                      />
                    }
                    label="Auto-process voice input"
                  />
                </Grid>
              </Grid>

              <Divider sx={{ my: 3 }} />

              <Typography variant="subtitle1" gutterBottom>
                Supported Audio Formats
              </Typography>
              <Box display="flex" gap={1} flexWrap="wrap">
                {formatsData?.data?.formats?.map((format) => (
                  <Chip
                    key={format}
                    label={format.toUpperCase()}
                    color="primary"
                  />
                ))}
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Max file size: {formatsData?.data?.max_file_size_mb}MB
              </Typography>
            </TabPanel>

            {/* Import Settings */}
            <TabPanel value={selectedTab} index={2}>
              <Typography variant="h6" gutterBottom>
                Data Import Settings
              </Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.autoCreateProducts}
                        onChange={(e) =>
                          handleSettingChange(
                            "autoCreateProducts",
                            e.target.checked
                          )
                        }
                      />
                    }
                    label="Auto-create products from dataset"
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.triggerAIAnalysis}
                        onChange={(e) =>
                          handleSettingChange(
                            "triggerAIAnalysis",
                            e.target.checked
                          )
                        }
                      />
                    }
                    label="Trigger AI analysis after import"
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.translateOnImport}
                        onChange={(e) =>
                          handleSettingChange(
                            "translateOnImport",
                            e.target.checked
                          )
                        }
                      />
                    }
                    label="Translate reviews on import"
                  />
                </Grid>
              </Grid>
            </TabPanel>

            {/* Display Settings */}
            <TabPanel value={selectedTab} index={3}>
              <Typography variant="h6" gutterBottom>
                Display Settings
              </Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Items per page"
                    value={settings.itemsPerPage}
                    onChange={(e) =>
                      handleSettingChange(
                        "itemsPerPage",
                        parseInt(e.target.value)
                      )
                    }
                    inputProps={{ min: 5, max: 100 }}
                    helperText="Number of items to display per page"
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.showSentimentIcons}
                        onChange={(e) =>
                          handleSettingChange(
                            "showSentimentIcons",
                            e.target.checked
                          )
                        }
                      />
                    }
                    label="Show sentiment icons"
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.showLanguageFlags}
                        onChange={(e) =>
                          handleSettingChange(
                            "showLanguageFlags",
                            e.target.checked
                          )
                        }
                      />
                    }
                    label="Show language flags"
                  />
                </Grid>
              </Grid>
            </TabPanel>
          </Paper>
        </Grid>

        {/* System Status and Info */}
        <Grid item xs={12} md={4}>
          <SystemStatusCard />

          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                System Information
              </Typography>
              <List>
                <ListItem>
                  <ListItemIcon>
                    <LanguageIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary="Supported Languages"
                    secondary={
                      languagesData?.data?.translation?.total_languages || 0
                    }
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <MicIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary="Voice Formats"
                    secondary={formatsData?.data?.formats?.length || 0}
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <UploadIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary="Max Upload Size"
                    secondary={`${formatsData?.data?.max_file_size_mb || 0}MB`}
                  />
                </ListItem>
              </List>
            </CardContent>
          </Card>

          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box display="flex" flexDirection="column" gap={1}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<RefreshIcon />}
                  onClick={() => window.location.reload()}
                >
                  Refresh Application
                </Button>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<InfoIcon />}
                  onClick={() => toast.info("Help documentation coming soon")}
                >
                  View Help
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Settings;


