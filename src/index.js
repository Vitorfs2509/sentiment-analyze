require('dotenv').config();
const express = require('express');
const cors = require('cors');

const analyzeBatch = require('./sentiment/analyze');
const { labelFrom } = require('./sentiment/label');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.post('/sentiment/analyze', async (req, res) => {
  try {
    const { items = [], language } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'items vazio ou inválido' });
    }
    const results = await analyzeBatch(items, { language });

    const avgScore = results.reduce((s, r) => s + (r.score ?? 0), 0) / results.length;
    const avgMag   = results.reduce((s, r) => s + (r.magnitude ?? 0), 0) / results.length;
    const overall  = labelFrom(avgScore, avgMag);

    res.json({ results, overall });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'falha ao analisar sentimentos' });
  }
});

const port = process.env.PORT || 5050;
app.listen(port, () => console.log(`Sentiment service on http://localhost:${port}`));
