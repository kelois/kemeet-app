require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
const Groq = require('groq-sdk');

ffmpeg.setFfmpegPath(ffmpegInstaller.path);
const app = express();
const port = process.env.PORT || 5000;
const uploadDir = path.join(__dirname, 'uploads');
const MAX_UPLOAD_BYTES = 100 * 1024 * 1024; // Conservative for Render/FFmpeg/Groq; tell clients to split longer media.
const allowedExtensions = new Set(['.webm', '.mp3', '.mp4', '.wav', '.m4a', '.mpeg', '.mpga']);
const allowedMimeTypes = new Set(['audio/webm', 'video/webm', 'audio/mpeg', 'audio/mp3', 'audio/mp4', 'video/mp4', 'application/mp4', 'audio/wav', 'audio/x-wav', 'audio/m4a', 'audio/x-m4a']);
const allowedLanguages = new Set(['English', 'Malay', 'Mandarin']);
fs.mkdirSync(uploadDir, { recursive: true });
app.use(cors(process.env.CORS_ORIGIN ? { origin: process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()) } : {}));
app.use(express.json({ limit: '1mb' }));
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const normalizeMimeType = (mimeType = '') => mimeType.toLowerCase().split(';')[0].trim();
const isSupportedMedia = (file) => {
  const extension = path.extname(file.originalname || '').toLowerCase();
  const mimeType = normalizeMimeType(file.mimetype);
  const extensionIsSupported = allowedExtensions.has(extension);
  // Some browsers send a generic type for a local upload. A known extension is
  // accepted in that case, but a conflicting known MIME type is rejected.
  const mimeIsSupportedOrGeneric = !mimeType || mimeType === 'application/octet-stream' || allowedMimeTypes.has(mimeType);
  return extensionIsSupported && mimeIsSupportedOrGeneric;
};
const mediaDebug = (...args) => { if (process.env.NODE_ENV !== 'production') console.log('[media]', ...args); };
const upload = multer({
  dest: uploadDir,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (req, file, callback) => {
    const accepted = isSupportedMedia(file);
    mediaDebug({ originalname: file.originalname, mimetype: file.mimetype, normalizedMimeType: normalizeMimeType(file.mimetype), accepted });
    callback(null, accepted);
  }
});

const removeFile = async (filePath) => { if (filePath) await fsp.unlink(filePath).catch(() => {}); };
const convertToMp3 = (inputPath) => new Promise((resolve, reject) => { const outputPath = path.join(uploadDir, `processed-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`); ffmpeg(inputPath).noVideo().audioCodec('libmp3lame').audioBitrate('96k').format('mp3').on('end', () => resolve(outputPath)).on('error', reject).save(outputPath); });
const publicError = (error, fallback) => {
  const status = error?.status || error?.statusCode;
  if (status === 429 || /rate.?limit/i.test(error?.message)) return [429, 'The AI service is busy. Please wait a moment and try again.'];
  if (status === 401 || status === 403) return [502, 'The AI service credentials are unavailable. Contact the administrator.'];
  return [500, fallback];
};
const debugTranslation = (...args) => { if (process.env.NODE_ENV !== 'production') console.log('[translation]', ...args); };
// Keep initial chunks deliberately small. A Mandarin output can use roughly one
// token per character, so a 2,000-character input avoids output-limit truncation.
const splitText = (text, maxChars = 2000) => {
  const paragraphs = String(text).replace(/\r\n/g, '\n').split(/\n{2,}/); const chunks = []; let current = '';
  const push = () => { if (current.trim()) chunks.push(current.trim()); current = ''; };
  paragraphs.forEach((paragraph) => { const sentences = paragraph.match(/[^.!?。！？]+[.!?。！？]*\s*/g) || [paragraph]; sentences.forEach((sentence) => { if (sentence.length > maxChars) { push(); for (let index = 0; index < sentence.length; index += maxChars) chunks.push(sentence.slice(index, index + maxChars)); } else if ((current + sentence).length > maxChars) { push(); current = sentence; } else current += sentence; }); if (current && !current.endsWith('\n\n')) current += '\n\n'; }); push(); return chunks;
};
const translateChunk = async (chunk, targetLanguage, chunkIndex, depth = 0) => {
  const completion = await groq.chat.completions.create({
    model: 'openai/gpt-oss-20b', temperature: 0, max_completion_tokens: 4096,
    messages: [
      { role: 'system', content: `Translate the following transcript completely into ${targetLanguage === 'Mandarin' ? 'Mandarin Chinese' : targetLanguage}. Do not summarize. Do not omit any sentence. Do not shorten the content. Return translation only.` },
      { role: 'user', content: chunk }
    ]
  });
  const choice = completion.choices[0]; const content = choice?.message?.content?.trim(); const finishReason = choice?.finish_reason;
  debugTranslation({ chunkIndex, depth, inputLength: chunk.length, outputLength: content?.length || 0, finishReason });
  if (content && finishReason !== 'length') return content;
  // A length finish is never accepted. Retry the same source text as smaller
  // sentence/paragraph chunks; this preserves order and prevents partial cache writes.
  if (depth < 4 && chunk.length > 500) {
    const smallerChunks = splitText(chunk, Math.max(500, Math.floor(chunk.length / 2)));
    if (smallerChunks.length > 1) {
      const pieces = [];
      for (let index = 0; index < smallerChunks.length; index += 1) pieces.push(await translateChunk(smallerChunks[index], targetLanguage, `${chunkIndex}.${index + 1}`, depth + 1));
      return pieces.join('\n\n');
    }
  }
  const error = new Error('Translation output was incomplete.'); error.status = 422; throw error;
};

app.get('/', (req, res) => res.send('KeMeet AI Backend is Awake and Running!'));
app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
  let convertedPath;
  try {
    if (!req.file) return res.status(400).json({ error: 'Choose a supported WEBM, MP3, MP4, WAV, or M4A file.', code: 'UNSUPPORTED_MEDIA' });
    mediaDebug({ originalname: req.file.originalname, mimetype: req.file.mimetype, normalizedMimeType: normalizeMimeType(req.file.mimetype), size: req.file.size });
    const language = ['en', 'ms', 'zh'].includes(req.body.language) ? req.body.language : undefined;
    convertedPath = await convertToMp3(req.file.path);
    const transcription = await groq.audio.transcriptions.create({ file: fs.createReadStream(convertedPath), model: 'whisper-large-v3', response_format: 'json', ...(language ? { language } : {}) });
    if (!transcription?.text?.trim()) throw new Error('The transcription service returned no text.');
    res.json({ text: transcription.text.trim() });
  } catch (error) { console.error('Transcription failed:', error.message); const [status, message] = publicError(error, 'Could not transcribe this media. Check its format, duration, and try again.'); res.status(status).json({ error: message });
  } finally { await removeFile(req.file?.path); await removeFile(convertedPath); }
});
app.post('/api/summarize', async (req, res) => {
  const transcript = typeof req.body?.transcript === 'string' ? req.body.transcript.trim() : '';
  if (!transcript) return res.status(400).json({ error: 'A transcript is required.' });
  if (transcript.length > 120000) return res.status(413).json({ error: 'This transcript is too long to summarize in one request. Please split it into smaller meetings.' });
  try { const completion = await groq.chat.completions.create({ model: 'openai/gpt-oss-20b', response_format: { type: 'json_object' }, temperature: 0.1, max_completion_tokens: 3000, messages: [{ role: 'system', content: 'Return valid JSON with exactly executiveSummary (string), keyDecisions (array of strings), and actionItems (array of strings). Do not put objects in arrays.' }, { role: 'user', content: `Transcript:\n${transcript}` }] }); const raw = completion.choices[0]?.message?.content; if (!raw || completion.choices[0]?.finish_reason === 'length') throw new Error('Summary output was incomplete.'); const result = JSON.parse(raw); const strings = (value) => Array.isArray(value) ? value.map((item) => typeof item === 'string' ? item.trim() : String(item?.task || item?.description || '')).filter(Boolean) : []; res.json({ summary: { executiveSummary: String(result.executiveSummary || '').trim(), keyDecisions: strings(result.keyDecisions), actionItems: strings(result.actionItems) } });
  } catch (error) { console.error('Summarization failed:', error.message); const [status, message] = publicError(error, 'Could not generate AI insights. Please try again.'); res.status(status).json({ error: message }); }
});
app.post('/api/translate', async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : ''; const targetLanguage = req.body?.targetLanguage;
  if (!text) return res.status(400).json({ error: 'A transcript is required for translation.' });
  if (!allowedLanguages.has(targetLanguage)) return res.status(400).json({ error: 'Unsupported translation language.' });
  try { const chunks = splitText(text); debugTranslation({ originalLength: text.length, chunks: chunks.length, targetLanguage }); const translated = []; for (let index = 0; index < chunks.length; index += 1) translated.push(await translateChunk(chunks[index], targetLanguage, index + 1)); const translatedText = translated.join('\n\n'); if (!translatedText.trim()) { const error = new Error('Translation output was empty.'); error.status = 422; throw error; } debugTranslation({ finalLength: translatedText.length, completedChunks: translated.length }); res.json({ translatedText, chunks: chunks.length });
  } catch (error) { console.error('Translation failed:', error.message); if (error.status === 422) return res.status(422).json({ error: 'Translation was incomplete. Please try again.' }); const [status, message] = publicError(error, 'Could not translate the complete transcript. Please try again.'); res.status(status).json({ error: message }); }
});
app.use((error, req, res, next) => { if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File is too large. The maximum upload size is 100 MB; split longer recordings first.' }); if (error) return res.status(400).json({ error: 'Invalid media upload.' }); next(); });
app.listen(port, () => console.log(`KeMeet backend running on port ${port}`));
