import React, { useState, useRef, useEffect } from "react";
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
  TextField,
  Rating,
  Chip,
  Alert,
  CircularProgress,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Paper,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  Mic as MicIcon,
  Stop as StopIcon,
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  Upload as UploadIcon,
  Language as LanguageIcon,
  Star as StarIcon,
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
} from "@mui/icons-material";
import { useQuery, useMutation, useQueryClient } from "react-query";
import toast from "react-hot-toast";
import { useDropzone } from "react-dropzone";
import {
  getProducts,
  processVoiceInput,
  getVoiceStats,
  getVoiceFormats,
  getSupportedLanguages,
} from "../services/api";

const VoiceInput = () => {
  const [selectedProduct, setSelectedProduct] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState("auto");
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [transcription, setTranscription] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  const mediaRecorderRef = useRef(null);
  const audioRef = useRef(null);
  const intervalRef = useRef(null);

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

  // Get voice formats
  const { data: formatsData } = useQuery("voiceFormats", getVoiceFormats);

  // Get voice stats
  const { data: voiceStats } = useQuery("voiceStats", getVoiceStats);

  // Process voice input mutation
  const processVoiceMutation = useMutation(processVoiceInput, {
    onSuccess: (data) => {
      toast.success("Voice input processed successfully");
      setTranscription(data.data.transcription || "");
      queryClient.invalidateQueries("voiceStats");
      queryClient.invalidateQueries(["productReviews", selectedProduct]);
    },
    onError: (error) => {
      toast.error("Failed to process voice input");
      console.error("Voice processing error:", error);
    },
    onSettled: () => {
      setIsProcessing(false);
    },
  });

  // Start recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      const chunks = [];
      mediaRecorder.ondataavailable = (event) => {
        chunks.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/wav" });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      // Start timer
      intervalRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      toast.error("Failed to access microphone");
      console.error("Recording error:", error);
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
  };

  // Process audio
  const handleProcessAudio = () => {
    if (!audioBlob || !selectedProduct) {
      toast.error("Please record audio and select a product");
      return;
    }

    setIsProcessing(true);
    const formData = new FormData();
    formData.append("audio", audioBlob, "recording.wav");
    formData.append("product_id", selectedProduct);
    formData.append("rating", rating);
    formData.append("title", title);
    formData.append("language", language);

    processVoiceMutation.mutate(formData);
  };

  // Handle file drop
  const onDrop = (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      setAudioBlob(file);
      const url = URL.createObjectURL(file);
      setAudioUrl(url);
      toast.success("Audio file uploaded successfully");
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "audio/*": [".wav", ".mp3", ".m4a", ".ogg", ".webm"],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  // Format time
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  // Cleanup
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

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
          Voice Input System
        </Typography>
        <Box display="flex" gap={2}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => {
              queryClient.invalidateQueries("voiceStats");
            }}
          >
            Refresh Stats
          </Button>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* Voice Recording Section */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Record Voice Review
              </Typography>

              {/* Product Selection */}
              <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Select Product</InputLabel>
                <Select
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  label="Select Product"
                >
                  {productsData?.data?.map((product) => (
                    <MenuItem key={product.id} value={product.id}>
                      {product.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* Rating */}
              <Box mb={3}>
                <Typography variant="subtitle2" gutterBottom>
                  Rating
                </Typography>
                <Rating
                  value={rating}
                  onChange={(event, newValue) => setRating(newValue)}
                  size="large"
                />
              </Box>

              {/* Title */}
              <TextField
                fullWidth
                label="Review Title (Optional)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                sx={{ mb: 3 }}
              />

              {/* Language */}
              <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Language</InputLabel>
                <Select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  label="Language"
                >
                  <MenuItem value="auto">Auto Detect</MenuItem>
                  {languagesData?.data?.voice_input?.language_codes?.map(
                    (lang) => (
                      <MenuItem key={lang} value={lang}>
                        {languagesData.data.voice_input.languages[lang]}
                      </MenuItem>
                    )
                  )}
                </Select>
              </FormControl>

              {/* Recording Controls */}
              <Box display="flex" alignItems="center" gap={2} mb={3}>
                <Button
                  variant="contained"
                  color={isRecording ? "error" : "primary"}
                  startIcon={isRecording ? <StopIcon /> : <MicIcon />}
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={!selectedProduct}
                  size="large"
                >
                  {isRecording ? "Stop Recording" : "Start Recording"}
                </Button>

                {isRecording && (
                  <Box display="flex" alignItems="center" gap={1}>
                    <CircularProgress size={20} />
                    <Typography variant="body2">
                      {formatTime(recordingTime)}
                    </Typography>
                  </Box>
                )}
              </Box>

              {/* Audio Player */}
              {audioUrl && (
                <Box mb={3}>
                  <Typography variant="subtitle2" gutterBottom>
                    Recorded Audio
                  </Typography>
                  <audio
                    ref={audioRef}
                    controls
                    src={audioUrl}
                    style={{ width: "100%" }}
                  />
                </Box>
              )}

              {/* Process Button */}
              <Button
                fullWidth
                variant="contained"
                color="success"
                onClick={handleProcessAudio}
                disabled={!audioBlob || !selectedProduct || isProcessing}
                startIcon={
                  isProcessing ? <CircularProgress size={20} /> : <PlayIcon />
                }
              >
                {isProcessing ? "Processing..." : "Process Audio"}
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* File Upload Section */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Upload Audio File
              </Typography>

              <Paper
                {...getRootProps()}
                sx={{
                  p: 4,
                  textAlign: "center",
                  border: "2px dashed",
                  borderColor: isDragActive ? "primary.main" : "grey.300",
                  bgcolor: isDragActive ? "action.hover" : "background.paper",
                  cursor: "pointer",
                  mb: 3,
                }}
              >
                <input {...getInputProps()} />
                <UploadIcon
                  sx={{ fontSize: 48, color: "text.secondary", mb: 2 }}
                />
                <Typography variant="h6" gutterBottom>
                  {isDragActive
                    ? "Drop the audio file here"
                    : "Drag & drop audio file here"}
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
                  Supported formats: {formatsData?.data?.formats?.join(", ")}
                  <br />
                  Max size: {formatsData?.data?.max_file_size_mb}MB
                </Typography>
              </Paper>

              {audioBlob && (
                <Alert severity="success" sx={{ mb: 2 }}>
                  <Box display="flex" alignItems="center">
                    <CheckCircleIcon sx={{ mr: 1 }} />
                    Audio file ready for processing
                  </Box>
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Transcription Results */}
        {transcription && (
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Transcription Results
                </Typography>
                <Paper sx={{ p: 2, bgcolor: "grey.50" }}>
                  <Typography variant="body1">{transcription}</Typography>
                </Paper>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Voice Statistics */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Voice Input Statistics
              </Typography>

              {voiceStats?.data ? (
                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6} md={3}>
                    <Box textAlign="center">
                      <Typography variant="h4" color="primary">
                        {voiceStats.data.total_voice_reviews}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Total Voice Reviews
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Box textAlign="center">
                      <Typography variant="h4" color="secondary">
                        {voiceStats.data.average_rating || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Average Rating
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Box textAlign="center">
                      <Typography variant="h4" color="success">
                        {voiceStats.data.language_distribution?.length || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Languages Used
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Box textAlign="center">
                      <Typography variant="h4" color="warning">
                        {
                          Object.keys(voiceStats.data.monthly_trend || {})
                            .length
                        }
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Active Months
                      </Typography>
                    </Box>
                  </Grid>
                </Grid>
              ) : (
                <Alert severity="info">
                  No voice statistics available yet.
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default VoiceInput;


