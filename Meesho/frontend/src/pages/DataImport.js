import React, { useState } from "react";
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Switch,
  Alert,
  CircularProgress,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Paper,
  Chip,
  Stepper,
  Step,
  StepLabel,
  StepContent,
} from "@mui/material";
import {
  Upload as UploadIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
} from "@mui/icons-material";
import { useQuery, useMutation, useQueryClient } from "react-query";
import toast from "react-hot-toast";
import { useDropzone } from "react-dropzone";
import { getProducts, importDataset, getLanguageStats } from "../services/api";

const DataImport = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [importOptions, setImportOptions] = useState({
    product_id: "",
    auto_create_products: true,
    trigger_ai_analysis: true,
    translate_reviews: false,
    target_language: "en",
  });
  const [importStep, setImportStep] = useState(0);
  const [importProgress, setImportProgress] = useState(0);

  const queryClient = useQueryClient();

  // Get products
  const { data: productsData, isLoading: productsLoading } = useQuery(
    "products",
    getProducts
  );

  // Get language stats
  const { data: languageStats } = useQuery("languageStats", getLanguageStats);

  // Import dataset mutation
  const importMutation = useMutation(importDataset, {
    onSuccess: (data) => {
      toast.success("Dataset imported successfully");
      setImportStep(3);
      queryClient.invalidateQueries("products");
      queryClient.invalidateQueries("languageStats");
    },
    onError: (error) => {
      toast.error("Import failed");
      console.error("Import error:", error);
      setImportStep(4);
    },
    onSettled: () => {
      setImportProgress(100);
    },
  });

  // Handle file drop
  const onDrop = (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      setSelectedFile(file);
      setImportStep(1);
      toast.success("File selected successfully");
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/json": [".json"],
    },
    maxFiles: 1,
    maxSize: 100 * 1024 * 1024, // 100MB
  });

  // Handle import
  const handleImport = () => {
    if (!selectedFile) {
      toast.error("Please select a file first");
      return;
    }

    setImportStep(2);
    setImportProgress(0);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setImportProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return prev;
        }
        return prev + 10;
      });
    }, 500);

    const formData = new FormData();
    formData.append("dataset", selectedFile);
    formData.append("product_id", importOptions.product_id);
    formData.append("auto_create_products", importOptions.auto_create_products);
    formData.append("trigger_ai_analysis", importOptions.trigger_ai_analysis);
    formData.append("translate_reviews", importOptions.translate_reviews);
    formData.append("target_language", importOptions.target_language);

    importMutation.mutate(formData);
  };

  // Reset import
  const resetImport = () => {
    setSelectedFile(null);
    setImportStep(0);
    setImportProgress(0);
    setImportOptions({
      product_id: "",
      auto_create_products: true,
      trigger_ai_analysis: true,
      translate_reviews: false,
      target_language: "en",
    });
  };

  const steps = ["Select File", "Configure Options", "Import Data", "Complete"];

  const getStepIcon = (step) => {
    if (step < importStep) {
      return <CheckCircleIcon color="success" />;
    } else if (step === importStep) {
      return <CircularProgress size={20} />;
    } else {
      return <InfoIcon color="disabled" />;
    }
  };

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
          Data Import System
        </Typography>
        <Box display="flex" gap={2}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => {
              queryClient.invalidateQueries("products");
              queryClient.invalidateQueries("languageStats");
            }}
          >
            Refresh Data
          </Button>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* Import Steps */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Import Process
              </Typography>

              <Stepper activeStep={importStep} orientation="vertical">
                <Step>
                  <StepLabel StepIconComponent={() => getStepIcon(0)}>
                    Select JSON File
                  </StepLabel>
                  <StepContent>
                    <Paper
                      {...getRootProps()}
                      sx={{
                        p: 4,
                        textAlign: "center",
                        border: "2px dashed",
                        borderColor: isDragActive ? "primary.main" : "grey.300",
                        bgcolor: isDragActive
                          ? "action.hover"
                          : "background.paper",
                        cursor: "pointer",
                        mb: 2,
                      }}
                    >
                      <input {...getInputProps()} />
                      <UploadIcon
                        sx={{ fontSize: 48, color: "text.secondary", mb: 2 }}
                      />
                      <Typography variant="h6" gutterBottom>
                        {isDragActive
                          ? "Drop the JSON file here"
                          : "Drag & drop JSON file here"}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        or click to select file
                      </Typography>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                        sx={{ mt: 1 }}
                      >
                        Max size: 100MB
                      </Typography>
                    </Paper>

                    {selectedFile && (
                      <Alert severity="success" sx={{ mb: 2 }}>
                        <Box display="flex" alignItems="center">
                          <CheckCircleIcon sx={{ mr: 1 }} />
                          Selected: {selectedFile.name} (
                          {(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                        </Box>
                      </Alert>
                    )}
                  </StepContent>
                </Step>

                <Step>
                  <StepLabel StepIconComponent={() => getStepIcon(1)}>
                    Configure Import Options
                  </StepLabel>
                  <StepContent>
                    <Grid container spacing={2}>
                      <Grid item xs={12} md={6}>
                        <FormControl fullWidth sx={{ mb: 2 }}>
                          <InputLabel>Target Product (Optional)</InputLabel>
                          <Select
                            value={importOptions.product_id}
                            onChange={(e) =>
                              setImportOptions({
                                ...importOptions,
                                product_id: e.target.value,
                              })
                            }
                            label="Target Product (Optional)"
                          >
                            <MenuItem value="">Auto-create products</MenuItem>
                            {productsData?.data?.map((product) => (
                              <MenuItem key={product.id} value={product.id}>
                                {product.name}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Grid>

                      <Grid item xs={12} md={6}>
                        <FormControl fullWidth sx={{ mb: 2 }}>
                          <InputLabel>Target Language</InputLabel>
                          <Select
                            value={importOptions.target_language}
                            onChange={(e) =>
                              setImportOptions({
                                ...importOptions,
                                target_language: e.target.value,
                              })
                            }
                            label="Target Language"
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
                    </Grid>

                    <Box sx={{ mb: 2 }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={importOptions.auto_create_products}
                            onChange={(e) =>
                              setImportOptions({
                                ...importOptions,
                                auto_create_products: e.target.checked,
                              })
                            }
                          />
                        }
                        label="Auto-create products from dataset"
                      />
                    </Box>

                    <Box sx={{ mb: 2 }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={importOptions.trigger_ai_analysis}
                            onChange={(e) =>
                              setImportOptions({
                                ...importOptions,
                                trigger_ai_analysis: e.target.checked,
                              })
                            }
                          />
                        }
                        label="Trigger AI analysis after import"
                      />
                    </Box>

                    <Box sx={{ mb: 2 }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={importOptions.translate_reviews}
                            onChange={(e) =>
                              setImportOptions({
                                ...importOptions,
                                translate_reviews: e.target.checked,
                              })
                            }
                          />
                        }
                        label="Translate reviews to target language"
                      />
                    </Box>

                    <Button
                      variant="contained"
                      onClick={handleImport}
                      disabled={!selectedFile || importMutation.isLoading}
                      startIcon={
                        importMutation.isLoading ? (
                          <CircularProgress size={20} />
                        ) : (
                          <UploadIcon />
                        )
                      }
                    >
                      {importMutation.isLoading
                        ? "Importing..."
                        : "Start Import"}
                    </Button>
                  </StepContent>
                </Step>

                <Step>
                  <StepLabel StepIconComponent={() => getStepIcon(2)}>
                    Importing Data
                  </StepLabel>
                  <StepContent>
                    <Box sx={{ mb: 2 }}>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        gutterBottom
                      >
                        Import Progress
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={importProgress}
                      />
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mt: 1 }}
                      >
                        {importProgress}% complete
                      </Typography>
                    </Box>
                  </StepContent>
                </Step>

                <Step>
                  <StepLabel StepIconComponent={() => getStepIcon(3)}>
                    Import Complete
                  </StepLabel>
                  <StepContent>
                    {importMutation.isSuccess ? (
                      <Alert severity="success" sx={{ mb: 2 }}>
                        <Box display="flex" alignItems="center">
                          <CheckCircleIcon sx={{ mr: 1 }} />
                          Dataset imported successfully!
                        </Box>
                      </Alert>
                    ) : importMutation.isError ? (
                      <Alert severity="error" sx={{ mb: 2 }}>
                        <Box display="flex" alignItems="center">
                          <ErrorIcon sx={{ mr: 1 }} />
                          Import failed. Please try again.
                        </Box>
                      </Alert>
                    ) : null}

                    <Button
                      variant="outlined"
                      onClick={resetImport}
                      startIcon={<RefreshIcon />}
                    >
                      Import Another Dataset
                    </Button>
                  </StepContent>
                </Step>
              </Stepper>
            </CardContent>
          </Card>
        </Grid>

        {/* Import Statistics */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Import Statistics
              </Typography>

              {languageStats?.data ? (
                <Box>
                  <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    mb={2}
                  >
                    <Typography variant="body2">Total Reviews</Typography>
                    <Chip
                      label={languageStats.data.total_reviews}
                      color="primary"
                    />
                  </Box>

                  <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    mb={2}
                  >
                    <Typography variant="body2">Languages</Typography>
                    <Chip
                      label={
                        Object.keys(
                          languageStats.data.supported_languages || {}
                        ).length
                      }
                      color="secondary"
                    />
                  </Box>

                  <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    mb={2}
                  >
                    <Typography variant="body2">Most Common</Typography>
                    <Chip
                      label={languageStats.data.most_common_language}
                      color="success"
                    />
                  </Box>
                </Box>
              ) : (
                <Alert severity="info">No data available yet.</Alert>
              )}
            </CardContent>
          </Card>

          {/* File Format Help */}
          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Supported Format
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                JSON files with the following structure:
              </Typography>
              <Paper
                sx={{
                  p: 2,
                  bgcolor: "grey.50",
                  fontFamily: "monospace",
                  fontSize: "0.8rem",
                }}
              >
                {`{
  "products": [
    {
      "name": "Product Name",
      "description": "Product Description",
      "category": "Category",
      "price": 100
    }
  ],
  "reviews": [
    {
      "text": "Review text",
      "rating": 5,
      "language": "en",
      "product_id": "product-id"
    }
  ]
}`}
              </Paper>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default DataImport;


