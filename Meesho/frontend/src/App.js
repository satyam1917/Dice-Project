import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { QueryClient, QueryClientProvider } from "react-query";
import { Toaster } from "react-hot-toast";
import { Box } from "@mui/material";

// Import components
import Navigation from "./components/Navigation";

// Import pages
import Dashboard from "./pages/Dashboard";
import ReviewSystem from "./pages/ReviewSystem";
import Analytics from "./pages/Analytics";
import VoiceInput from "./pages/VoiceInput";
import DataImport from "./pages/DataImport";
import Settings from "./pages/Settings";

// Create theme
const theme = createTheme({
  palette: {
    primary: {
      main: "#ff6b35",
      light: "#ff8a65",
      dark: "#e64a19",
    },
    secondary: {
      main: "#2196f3",
      light: "#64b5f6",
      dark: "#1976d2",
    },
    background: {
      default: "#f5f5f5",
      paper: "#ffffff",
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 500,
    },
  },
  shape: {
    borderRadius: 8,
  },
});

// Create query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Router>
          <Box sx={{ display: "flex" }}>
            <Navigation />
            <Box
              component="main"
              sx={{
                flexGrow: 1,
                p: 3,
                width: { sm: `calc(100% - 0px)` },
                mt: 8, // Account for AppBar height
              }}
            >
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/reviews" element={<ReviewSystem />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/voice" element={<VoiceInput />} />
                <Route path="/import" element={<DataImport />} />
                <Route path="/settings" element={<Settings />} />
              </Routes>
            </Box>
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: "#363636",
                  color: "#fff",
                },
                success: {
                  duration: 3000,
                  iconTheme: {
                    primary: "#4caf50",
                    secondary: "#fff",
                  },
                },
                error: {
                  duration: 5000,
                  iconTheme: {
                    primary: "#f44336",
                    secondary: "#fff",
                  },
                },
              }}
            />
          </Box>
        </Router>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
