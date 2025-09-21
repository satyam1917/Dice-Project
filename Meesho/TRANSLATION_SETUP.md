# Translation Service Setup Guide

## Current Status

The translation service is currently using **fallback translation** because the Google Gemini API quota has been exceeded.

## Alternative AI Providers

### 1. OpenAI GPT (Recommended)

- **Cost**: $0.0015 per 1K tokens (very affordable)
- **Quality**: Excellent for translation
- **Setup**:
  1. Get API key from https://platform.openai.com/api-keys
  2. Add to environment variables:
     ```bash
     OPENAI_API_KEY=your_openai_api_key_here
     ```
  3. Restart the server

### 2. Azure Translator

- **Cost**: $10 per 1M characters (very cheap)
- **Quality**: Professional translation service
- **Setup**:
  1. Create Azure account and Translator resource
  2. Get API key and endpoint
  3. Add to environment variables:
     ```bash
     AZURE_TRANSLATOR_KEY=your_azure_key_here
     AZURE_TRANSLATOR_ENDPOINT=https://your-region.cognitiveservices.azure.com/
     ```
  4. Restart the server

### 3. Google Translate API (Alternative)

- **Cost**: $20 per 1M characters
- **Quality**: Excellent
- **Setup**:
  1. Enable Google Translate API in Google Cloud Console
  2. Create service account and download JSON key
  3. Set environment variable:
     ```bash
     GOOGLE_TRANSLATE_CREDENTIALS=path/to/service-account-key.json
     ```

## Quick Setup (OpenAI - Recommended)

1. **Get OpenAI API Key**:

   - Go to https://platform.openai.com/api-keys
   - Create a new API key
   - Copy the key

2. **Add to Environment**:

   ```bash
   # Add to your .env file or set as environment variable
   OPENAI_API_KEY=sk-your-key-here
   ```

3. **Restart Server**:

   ```bash
   npm start
   ```

4. **Verify Setup**:
   - Visit: http://localhost:3000/api/enhanced-reviews/translation-providers
   - Check if OpenAI is available

## Voice Feature Issues

The voice feature might not be working due to:

1. **Browser permissions** - Allow microphone access
2. **HTTPS requirement** - Some browsers require HTTPS for microphone access
3. **Audio format support** - Check browser compatibility

### Quick Fixes:

1. **Enable HTTPS** (for production):

   ```bash
   # Use a tool like ngrok for local HTTPS
   npx ngrok http 3000
   ```

2. **Test Voice Feature**:
   - Open browser console
   - Check for microphone permission errors
   - Try different browsers (Chrome works best)

## Current Translation Quality

Even with fallback translation, the system provides:

- ✅ **200+ Hindi words** mapped for reviews
- ✅ **Context-aware translation** for e-commerce terms
- ✅ **Automatic language detection**
- ✅ **Batch translation support**

## Monitoring

Check translation provider status:

```bash
curl http://localhost:3000/api/enhanced-reviews/translation-providers
```

## Cost Comparison

| Provider           | Cost per 1M chars | Quality      | Setup  |
| ------------------ | ----------------- | ------------ | ------ |
| OpenAI GPT-3.5     | $1.50             | Excellent    | Easy   |
| Azure Translator   | $10.00            | Professional | Medium |
| Google Translate   | $20.00            | Excellent    | Medium |
| Fallback (Current) | Free              | Good         | None   |

## Recommendation

**Use OpenAI GPT-3.5** for the best balance of cost, quality, and ease of setup.
