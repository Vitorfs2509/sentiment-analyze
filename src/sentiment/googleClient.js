// src/sentiment/googleClient.js
// Comportamento:
// - Se USE_MOCK=true: usa um mock por palavras/expressões com pesos mais fortes (para dev e testes off-line).
// - Se USE_MOCK=false: usa Google Cloud Natural Language API (v2) para analyzeSentiment.
// Observação: não faça commit da sua chave JSON. Use GOOGLE_APPLICATION_CREDENTIALS no .env.

const useMock = String(process.env.USE_MOCK || 'true').toLowerCase() === 'true';

// Log de conferência ao subir o serviço
console.log('USE_MOCK =', useMock, '| GOOGLE_APPLICATION_CREDENTIALS =', process.env.GOOGLE_APPLICATION_CREDENTIALS);

function stripAccents(s = '') {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

async function analyzeWithGoogle(text, language) {
  if (useMock) {
    // ===== MOCK REFINADO (v3 - Stems, sem duplicatas) =====
    const raw = text || '';
    const t = stripAccents(raw);
    
    // 1) Listas (palavras-raiz para pegar masc/fem/plural)
    // Não inclua acentos aqui, eles são removidos pelo stripAccents
    const phrasePos = [
      'melhor empresa', 'melhor lugar do mundo', 'melhor sal', 'salario excelente',
      'salario acima da media', 'otima lideranca', 'boa comunicacao'
    ];
    const phraseNeg = [
      'pior salario', 'salario baixo', 'gestao ruim', 'ambiente toxico', 'equipe toxica'
    ];
    
    // Usamos stems (raízes) para pegar variações
    const tokenPos = [
      'excelente','otim', // otimo, otima, otimos
      'bom', 'boa', // bom, boa
      'perfeit', // perfeito, perfeita
      'incrivel', 'maravilh', // incrivel, maravilhoso, maravilhosa
      'just', // justo, justa
      'satisfeit', // satisfeito, satisfeita
      'feliz', 'orgulh', // feliz, orgulho
      'grat', // grato, grata
      'clar', 'transparente', // claro, clara
      'organizad' // organizado, organizada
    ];
    const tokenNeg = [
      'ruim', 'pessim', // pessimo, pessima
      'horrivel', 'terrivel',
      'triste', 'injust', // injusto, injusta
      'explorador', 'estressante',
      'sobrecarregad', // sobrecarregado, sobrecarregada
      'toxic', // toxico, toxica
      'abusiv', // abusivo, abusiva
      'assedi' // assedio
    ];
    
    const intensifiers = ['muito','super','extremamente','demais','demais!','demais!!','realmente','de verdade', 'completamente'];
    const superPos = ['melhor da minha vida','melhor que ja tive'];
    const superNeg = ['pior do mundo','nunca mais','jamais','horrivel demais'];
    
    // 2) pesos
    const W_PHRASE   = 0.55;
    const W_TOKEN    = 0.35; // Peso padrão por palavra-chave
    const W_SEVERE   = 0.70; // quando detecta termos pesados (abuso, assédio, tóxico)
    
    let score = 0;
    let severeHit = false;

    // Helper: usa `t.includes` para stems (ex: "otim" bate com "otimo" e "otima")
    const norm = s => stripAccents(s); // stripAccents já faz toLowerCase
    const hasAny = (arr) => arr.some(k => t.includes(norm(k)));
    const addForAny = (arr, w) => arr.forEach(k => { if (t.includes(norm(k))) score += w; });

    addForAny(phrasePos, +W_PHRASE);
    addForAny(phraseNeg, -W_PHRASE);
    addForAny(tokenPos,  +W_TOKEN);
    addForAny(tokenNeg,  -W_TOKEN);

    // severidades explícitas
    if (hasAny(['assedio','abusiv','ambiente toxico','equipe toxica'])) {
      score -= W_SEVERE;
      severeHit = true;
    }
    if (hasAny(['perfeit','melhor empresa','melhor lugar do mundo'])) {
      score += 0.45;
    }

    // intensificadores amplificam o módulo do score
    if (hasAny(intensifiers) || hasAny(superPos) || hasAny(superNeg)) {
      score *= 1.25;
    }

    // ênfase gráfica: CAPS + !/!!! aumentam magnitude
    const letters = raw.replace(/[^A-Za-zÁ-ú]/g,'');
    const upperRatio = letters ? (letters.match(/[A-ZÁ-Ú]/g)||[]).length / letters.length : 0;
    const excls = (raw.match(/!/g) || []).length;
  	const emph = Math.min(0.4, (upperRatio > 0.5 ? 0.2 : 0) + Math.min(0.2, excls * 0.07));
  	if (score > 0) score = Math.min(1, score + emph * 0.2);
  	if (score < 0) score = Math.max(-1, score - emph * 0.2);

    // clamp final
    score = Math.max(-1, Math.min(1, score));
    // magnitude: base no |score| + bônus de ênfase + severidade; limite em 2.0
  	let magnitude = Math.abs(score) + 0.6 + (emph) + (severeHit ? 0.25 : 0);
  	magnitude = Math.max(0.4, Math.min(2.0, magnitude));

  	return { score, magnitude };
  }

  // ===== GOOGLE REAL =====
  try {
    const { LanguageServiceClient } = require('@google-cloud/language').v2;
    const client = new LanguageServiceClient();

    const request = {
      document: { content: text || '', type: 'PLAIN_TEXT' },
      encodingType: 'UTF8'
    };

    const [resp] = await client.analyzeSentiment(request);
    const { score = 0, magnitude = 0 } = resp.documentSentiment ?? {};
    return { score, magnitude };
  } catch (e) {
    console.error('Google API ERROR:', e?.code, e?.message, e?.details);
    throw e;
  }
}

module.exports = { analyzeWithGoogle };