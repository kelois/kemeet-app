// backend/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
const Groq = require('groq-sdk'); 

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const upload = multer({ dest: 'uploads/' });

const convertToMp3 = (inputPath) => {
  return new Promise((resolve, reject) => {
    const outputPath = path.join(__dirname, 'uploads', `processed-${Date.now()}.mp3`);
    ffmpeg(inputPath)
      .toFormat('mp3')
      .audioBitrate('128k')
      .on('end', () => resolve(outputPath))
      .on('error', (err) => reject(err))
      .save(outputPath);
  });
};

// 🟢 HEALTH CHECK ENDPOINT
app.get('/', (req, res) => res.send('KeMeet AI Backend is Awake and Running! 🚀'));

app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
  let tempMp3Path = null;
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
    console.log(`📥 Received: ${req.file.originalname}`);
    
    tempMp3Path = await convertToMp3(req.file.path);
    const transcription = await groq.audio.transcriptions.create({
      file: fs.createReadStream(tempMp3Path),
      model: "whisper-large-v3", 
      response_format: "json",
      language: "en", 
    });

    console.log('✅ Transcription successful!');
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    if (fs.existsSync(tempMp3Path)) fs.unlinkSync(tempMp3Path);

    res.json({ text: transcription.text });
  } catch (error) {
    console.error('❌ Groq Transcription Error:', error.message);
    res.status(500).json({ error: "Groq Error: " + error.message });
  }
});

app.post('/api/summarize', async (req, res) => {
  const { transcript } = req.body;
  try {
    console.log("🧠 Summarizing with Groq GPT-OSS...");
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You are an expert meeting assistant. Summarize the transcript into a JSON object with EXACTLY these keys: executiveSummary (string), keyDecisions (array of STRINGS), and actionItems (array of STRINGS). DO NOT put JSON objects inside the arrays."
        },
        { role: "user", content: `Transcript: ${transcript}` }
      ],
      model: "openai/gpt-oss-20b", 
      response_format: { type: "json_object" },
      temperature: 0.1 
    });

    let result = JSON.parse(chatCompletion.choices[0].message.content);
    
    // ⭐ SANITIZER: Prevent React Crashes
    const flattenArray = (arr) => {
        if (!Array.isArray(arr)) return [];
        return arr.map(item => {
            if (typeof item === 'object' && item !== null) {
                return Object.values(item).filter(val => val).join(' - ');
            }
            return String(item);
        });
    };

    result.keyDecisions = flattenArray(result.keyDecisions);
    result.actionItems = flattenArray(result.actionItems);

    console.log("✅ Summarization successful and data sanitized!");
    res.json({ summary: result });
  } catch (error) {
    console.error('❌ Summarization Error:', error.message);
    res.status(500).json({ error: 'Failed to generate summary.' });
  }
});

app.post('/api/translate', async (req, res) => {
  const { text, targetLanguage } = req.body;
  if (!text) return res.status(400).json({ error: "No text provided." });

  try {
    console.log(`🌍 Translating to ${targetLanguage}...`);
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: `You are a strict translation API. Translate the following text into ${targetLanguage}. You MUST return ONLY the translated text. Do not return empty. Do not add conversational filler.`
        },
        { role: "user", content: text }
      ],
      model: "openai/gpt-oss-20b", 
      temperature: 0.1, 
    });

    const translated = chatCompletion.choices[0]?.message?.content || "";
    if (!translated.trim()) throw new Error("AI generated an empty translation.");

    res.json({ translatedText: translated.trim() });
  } catch (error) {
    console.error('❌ Translation Error:', error.message);
    if (error.message.includes('429')) {
      return res.status(429).json({ error: "Too many requests. Please wait 10 seconds." });
    }
    res.status(500).json({ error: 'Failed to translate. Please try again.' });
  }
});

app.listen(port, () => {
  console.log(`🚀 KeMeet Backend (Groq Powered) running on http://localhost:5000`);
});