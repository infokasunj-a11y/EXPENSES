const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const os = require('os');
const JSONDatabase = require('./database');

const app = express();
app.enable('trust proxy');
const PORT = process.env.PORT || 3001;

// Initialize JSON database
const db = new JSONDatabase();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve static assets from built frontend
app.use(express.static(path.join(__dirname, 'dist')));

// Helper to manually read .env variables (if user decides to add environment settings later)
function getEnv(key) {
    try {
        const envPath = path.join(__dirname, '.env');
        if (fs.existsSync(envPath)) {
            const envContent = fs.readFileSync(envPath, 'utf-8');
            const lines = envContent.split(/\r?\n/);
            for (const line of lines) {
                const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
                if (match && match[1] === key) {
                    return match[2] ? match[2].trim() : '';
                }
            }
        }
    } catch (e) {
        // Silently ignore if .env does not exist
    }
    return undefined;
}

// Helper to get local network IP
function getLocalIP() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

// API Routes

// Get all transactions
app.get('/api/transactions', async (req, res) => {
  try {
    const transactions = await db.getAll();
    res.json(transactions);
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// Create new transaction
app.post('/api/transactions', async (req, res) => {
  try {
    const { amount, type, category, date, notes, addedBy } = req.body;
    
    if (amount === undefined || !type || !category) {
      return res.status(400).json({ error: 'Missing required fields (amount, type, category)' });
    }

    const newTx = await db.create({ amount, type, category, date, notes, addedBy });
    res.status(201).json(newTx);
  } catch (error) {
    console.error('Error creating transaction:', error);
    res.status(500).json({ error: 'Failed to create transaction' });
  }
});

// Update transaction
app.put('/api/transactions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, type, category, date, notes, addedBy } = req.body;
    
    const updatedTx = await db.update(id, { amount, type, category, date, notes, addedBy });
    if (!updatedTx) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    
    res.json(updatedTx);
  } catch (error) {
    console.error('Error updating transaction:', error);
    res.status(500).json({ error: 'Failed to update transaction' });
  }
});

// Delete transaction
app.delete('/api/transactions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await db.delete(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    res.json({ success: true, message: 'Transaction deleted' });
  } catch (error) {
    console.error('Error deleting transaction:', error);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

// --- ICAO 9303 Passport MRZ Verification Helpers & Country Map ---
const MRZ_COUNTRIES = {
  'D<<': 'Germany', DEU: 'Germany', GBR: 'United Kingdom', FRA: 'France',
  NLD: 'Netherlands', USA: 'United States', AUS: 'Australia', IND: 'India',
  CHN: 'China', RUS: 'Russia', CHE: 'Switzerland', ITA: 'Italy', ESP: 'Spain',
  POL: 'Poland', CZE: 'Czech Republic', ISR: 'Israel', CAN: 'Canada',
  JPN: 'Japan', KOR: 'South Korea', SGP: 'Singapore', MYS: 'Malaysia',
  LKA: 'Sri Lanka', AUT: 'Austria', BEL: 'Belgium', SWE: 'Sweden',
  NOR: 'Norway', DNK: 'Denmark', FIN: 'Finland', IRL: 'Ireland',
  NZL: 'New Zealand', PRT: 'Portugal', UKR: 'Ukraine', ROU: 'Romania',
  HUN: 'Hungary', BRA: 'Brazil', ARG: 'Argentina', ZAF: 'South Africa',
  ARE: 'United Arab Emirates', SAU: 'Saudi Arabia', THA: 'Thailand',
  IDN: 'Indonesia', VNM: 'Vietnam', PHL: 'Philippines', PAK: 'Pakistan',
  BGD: 'Bangladesh', NPL: 'Nepal', MDV: 'Maldives', TUR: 'Turkey',
  GRC: 'Greece', HRV: 'Croatia', SVN: 'Slovenia', SVK: 'Slovakia',
  EST: 'Estonia', LVA: 'Latvia', LTU: 'Lithuania', LUX: 'Luxembourg',
  ISL: 'Iceland', MLT: 'Malta', CYP: 'Cyprus', BGR: 'Bulgaria',
  SRB: 'Serbia', MEX: 'Mexico', CHL: 'Chile', COL: 'Colombia',
  EGY: 'Egypt', MAR: 'Morocco', KEN: 'Kenya', HKG: 'Hong Kong', TWN: 'Taiwan'
};

function computeMrzCheckDigit(str) {
  const weights = [7, 3, 1];
  let sum = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    let val = 0;
    if (ch >= '0' && ch <= '9') {
      val = ch.charCodeAt(0) - 48;
    } else if (ch >= 'A' && ch <= 'Z') {
      val = ch.charCodeAt(0) - 55;
    } else {
      val = 0; // '<' or filler
    }
    sum += val * weights[i % 3];
  }
  return String(sum % 10);
}

function parseMrzYYMMDD(yymmdd, isDob = true) {
  if (!/^\d{6}$/.test(yymmdd)) return '';
  const yy = parseInt(yymmdd.slice(0, 2), 10);
  const mm = yymmdd.slice(2, 4);
  const dd = yymmdd.slice(4, 6);
  const currentYY = new Date().getFullYear() % 100;
  const fullYear = isDob ? (yy > currentYY ? 1900 + yy : 2000 + yy) : 2000 + yy;
  return `${fullYear}-${mm}-${dd}`;
}

function toTitleCase(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function verifyPassportMrz(rawLine1, rawLine2) {
  const line1 = String(rawLine1 || '').replace(/\s+/g, '').toUpperCase();
  const line2 = String(rawLine2 || '').replace(/\s+/g, '').toUpperCase();

  if (line2.length < 28) {
    return { valid: false, passportOk: false, dobOk: false };
  }

  const passportField = line2.slice(0, 9);
  const passportCheck = line2[9];
  const passportOk = /^\d$/.test(passportCheck) && computeMrzCheckDigit(passportField) === passportCheck;

  const countryCode = line2.slice(10, 13);
  const dobField = line2.slice(13, 19);
  const dobCheck = line2[19];
  const dobOk = /^\d{6}$/.test(dobField) && /^\d$/.test(dobCheck) && computeMrzCheckDigit(dobField) === dobCheck;

  const genderChar = line2[20];
  let mrzName = '';
  if (line1.length >= 10 && line1.startsWith('P')) {
    const nameRaw = line1.slice(5);
    const [surnameRaw, givenRaw] = nameRaw.split('<<');
    const surname = (surnameRaw || '').replace(/<+/g, ' ').trim();
    const given = (givenRaw || '').replace(/<+/g, ' ').trim();
    const combined = [given, surname].filter(Boolean).join(' ');
    if (combined) mrzName = toTitleCase(combined);
  }

  return {
    valid: passportOk && dobOk,
    passportOk,
    dobOk,
    passportNo: passportOk ? passportField.replace(/<+$/g, '') : '',
    dob: dobOk ? parseMrzYYMMDD(dobField, true) : '',
    country: MRZ_COUNTRIES[countryCode] || '',
    countryCode,
    gender: genderChar === 'M' || genderChar === 'F' ? genderChar : '',
    fullName: mrzName
  };
}

function getGeminiApiKey() {
  const raw = process.env.GEMINI_API_KEY || getEnv('GEMINI_API_KEY') || '';
  return String(raw).replace(/^["']|["']$/g, '').trim();
}

// Lightweight Keep-Alive Health Endpoint
app.get('/api/health', (req, res) => {
  res.json({ ok: true, ts: Date.now() });
});

// Check AI Passport Scanner status
app.get('/api/passport-status', (req, res) => {
  const apiKey = getGeminiApiKey();
  res.json({ configured: Boolean(apiKey), cachedModel: cachedGeminiModel });
});

let cachedGeminiModel = null;
const thinkingUnsupportedModels = new Set();

async function discoverActiveGeminiModels(apiKey) {
  try {
    const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
    const listRes = await fetch(listUrl, { signal: AbortSignal.timeout(8000) });
    if (!listRes.ok) return [];
    const listData = await listRes.json();
    const valid = (listData.models || [])
      .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter((name) => name && /gemini/i.test(name) && !/embedding|imagen|veo|tts|aqa|robotics|audio|thinking/i.test(name));

    // Prefer fast Flash-Lite, then standard Flash, then others (newest version first)
    const flashLite = valid.filter((n) => /flash-lite/i.test(n)).sort().reverse();
    const flashStd = valid.filter((n) => /flash/i.test(n) && !/flash-lite/i.test(n) && !/pro/i.test(n)).sort().reverse();
    const others = valid.filter((n) => !/flash/i.test(n)).sort().reverse();
    return [...flashLite, ...flashStd, ...others];
  } catch (err) {
    console.error('[WARN] Failed to list Gemini models:', err.message);
    return [];
  }
}

// Scan Passport Image with Gemini Vision AI + ICAO 9303 MRZ Checksum Verification
app.post('/api/scan-passport', async (req, res) => {
  const startedAt = Date.now();
  try {
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY_MISSING',
        message: 'Gemini API key is not configured on the server (GEMINI_API_KEY).'
      });
    }

    const { imageBase64, mimeType } = req.body || {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ error: 'Missing imageBase64 payload' });
    }

    // Strip data URL prefix if sent by client
    let cleanBase64 = imageBase64.trim();
    let detectedMime = mimeType || 'image/jpeg';
    const dataUrlMatch = cleanBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (dataUrlMatch) {
      detectedMime = dataUrlMatch[1];
      cleanBase64 = dataUrlMatch[2];
    }

    const promptText = [
      'Read this passport bio-data page photo and return strict JSON:',
      '{"fullName":"Given Names + Surname in English Title Case","country":"Full English nationality country","passportNo":"UPPERCASE_NO_SPACES","dob":"YYYY-MM-DD","gender":"M or F or empty","mrzLine1":"44-char MRZ line 1 or empty","mrzLine2":"44-char MRZ line 2 or empty"}'
    ].join(' ');

    const buildPayload = (disableThinking) => ({
      contents: [
        {
          parts: [
            { text: promptText },
            {
              inline_data: {
                mime_type: detectedMime,
                data: cleanBase64
              }
            }
          ]
        }
      ],
      generationConfig: disableThinking
        ? {
            temperature: 0,
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingBudget: 0 }
          }
        : {
            temperature: 0,
            responseMimeType: 'application/json'
          }
    });

    const triedModels = new Set();
    const initialModels = [
      cachedGeminiModel,
      'gemini-2.5-flash-lite',
      'gemini-flash-lite-latest',
      'gemini-3.8-flash',
      'gemini-flash-latest',
      'gemini-2.5-flash'
    ].filter(Boolean);
    let geminiResult = null;
    let modelUsed = '';
    let lastErrorText = '';

    const callGeminiModel = async (model, disableThinking) => {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload(disableThinking)),
        signal: AbortSignal.timeout(12000)
      });
    };

    const tryModelList = async (modelList) => {
      for (const model of modelList) {
        if (triedModels.has(model)) continue;
        triedModels.add(model);

        try {
          const useNoThink = !thinkingUnsupportedModels.has(model);
          let apiRes = await callGeminiModel(model, useNoThink);

          // If model rejects thinkingConfig (400), retry immediately without thinkingConfig
          if (apiRes.status === 400 && useNoThink) {
            const errBody = await apiRes.text();
            if (/thinking/i.test(errBody)) {
              thinkingUnsupportedModels.add(model);
              apiRes = await callGeminiModel(model, false);
            } else {
              lastErrorText = errBody;
              console.error(`[WARN] Gemini model ${model} returned 400:`, errBody.slice(0, 300));
              continue;
            }
          }

          if (apiRes.ok) {
            cachedGeminiModel = model;
            modelUsed = model;
            geminiResult = await apiRes.json();
            return { ok: true };
          }

          lastErrorText = await apiRes.text();
          console.error(`[WARN] Gemini model ${model} returned ${apiRes.status}:`, lastErrorText.slice(0, 300));
          if (apiRes.status === 401 || apiRes.status === 403) {
            return { authError: true };
          }
        } catch (err) {
          lastErrorText = err.message;
          console.error(`[WARN] Gemini model ${model} error:`, err.message);
        }
      }
      return { ok: false };
    };

    const firstAttempt = await tryModelList(initialModels);
    if (firstAttempt.authError) {
      return res.status(401).json({
        error: 'GEMINI_API_KEY_INVALID',
        message: 'Invalid Gemini API key or permission denied.'
      });
    }

    // If hardcoded models were retired/404, dynamically discover active models for this API key
    if (!geminiResult) {
      const discovered = await discoverActiveGeminiModels(apiKey);
      const secondAttempt = await tryModelList(discovered.slice(0, 5));
      if (secondAttempt.authError) {
        return res.status(401).json({
          error: 'GEMINI_API_KEY_INVALID',
          message: 'Invalid Gemini API key or permission denied.'
        });
      }
    }

    if (!geminiResult) {
      return res.status(502).json({
        error: 'GEMINI_REQUEST_FAILED',
        message: 'Failed to process passport image with Vision AI.',
        details: lastErrorText.slice(0, 200)
      });
    }

    const rawText = geminiResult?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const cleanedJson = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    let parsed = {};
    try {
      parsed = JSON.parse(cleanedJson);
    } catch (e) {
      return res.status(502).json({
        error: 'PARSE_ERROR',
        message: 'Vision AI response could not be parsed as JSON.'
      });
    }

    // Layer 2: Verify extracted fields using ICAO 9303 MRZ mathematical check digits
    const mrz = verifyPassportMrz(parsed.mrzLine1, parsed.mrzLine2);

    const finalResult = {
      fullName: (parsed.fullName || mrz.fullName || '').trim(),
      country: (mrz.country || parsed.country || '').trim(),
      passportNo: (mrz.passportOk && mrz.passportNo ? mrz.passportNo : (parsed.passportNo || '')).trim().toUpperCase(),
      dob: (mrz.dobOk && mrz.dob ? mrz.dob : (parsed.dob || '')).trim(),
      gender: (mrz.gender || parsed.gender || '').trim().toUpperCase(),
      mrzVerified: mrz.valid,
      mrzChecks: {
        passportOk: mrz.passportOk,
        dobOk: mrz.dobOk
      },
      modelUsed,
      durationMs: Date.now() - startedAt,
      engine: mrz.valid ? 'Gemini Vision AI + MRZ Verified' : 'Gemini Vision AI'
    };

    res.json(finalResult);
  } catch (error) {
    console.error('Passport scan error:', error);
    res.status(500).json({ error: 'Failed to scan passport', message: error.message });
  }
});

// --- Guest Register Routes ---

app.get('/api/guests', async (req, res) => {
  try {
    const guests = await db.getAllGuests();
    res.json(guests);
  } catch (error) {
    console.error('Error fetching guests:', error);
    res.status(500).json({ error: 'Failed to fetch guests' });
  }
});

app.post('/api/guests', async (req, res) => {
  try {
    const { fullName, passportNo } = req.body || {};
    if (!fullName && !passportNo) {
      return res.status(400).json({ error: 'Please provide at least Guest Name or Passport No' });
    }
    const newGuest = await db.createGuest(req.body);
    res.status(201).json(newGuest);
  } catch (error) {
    console.error('Error creating guest:', error);
    res.status(500).json({ error: 'Failed to save guest record' });
  }
});

app.put('/api/guests/:id', async (req, res) => {
  try {
    const updated = await db.updateGuest(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ error: 'Guest record not found' });
    }
    res.json(updated);
  } catch (error) {
    console.error('Error updating guest:', error);
    res.status(500).json({ error: 'Failed to update guest record' });
  }
});

app.delete('/api/guests/:id', async (req, res) => {
  try {
    const deleted = await db.deleteGuest(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Guest record not found' });
    }
    res.json({ success: true, message: 'Guest record deleted' });
  } catch (error) {
    console.error('Error deleting guest:', error);
    res.status(500).json({ error: 'Failed to delete guest record' });
  }
});

// Serve frontend routing fallback (SPA support)
app.get('*', (req, res) => {
  const indexPath = path.join(__dirname, 'dist', 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(404).send('Frontend not built yet. Please run build script first.');
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n======================================================`);
  console.log(`Family Budget Tracker Backend is running!`);
  console.log(`Local Access: http://localhost:${PORT}`);
  console.log(`WiFi Network Access: http://${getLocalIP()}:${PORT}`);
  console.log(`======================================================\n`);
});
