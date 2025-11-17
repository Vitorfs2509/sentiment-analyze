const { tryShortAnswer } = require('./shortLexicon');
const { analyzeWithGoogle } = require('./googleClient');
const { labelFrom } = require('./label');

async function analyzeBatch(items, { language } = {}) {
  const out = [];
  for (const it of items) {
    // MUDANÇA 1: Capturamos os dados da seção que vêm do dashboard
    const { questionId, answerText, sectionId, sectionName } = it;

    // 1) Respostas curtas com dicionário/direcionalidade
    const shortHit = tryShortAnswer(questionId, answerText);
    if (shortHit) {
      out.push({ 
        questionId, 
        // MUDANÇA 2: Adicionamos os dados da seção na resposta
        sectionId: sectionId || 'sem_secao',
        sectionName: sectionName || 'Sem Seção',
        ...shortHit 
      });
      continue;
    }

    // 2) IA (mock ou Google real)
    const { score, magnitude } = await analyzeWithGoogle(answerText || '', language);
    const labeled = labelFrom(score, magnitude);
    out.push({
      // MUDANÇA 3: Adicionamos os dados da seção aqui também
      sectionId: sectionId || 'sem_secao',
      sectionName: sectionName || 'Sem Seção',
      questionId,
      ...labeled,
      // Garantia de que o score/magnitude corretos estão aqui
      score: score, 
      magnitude: magnitude,
      source: (process.env.USE_MOCK || 'true') === 'true' ? 'mock' : 'google'
    });
  }
  return out;
}

module.exports = analyzeBatch;