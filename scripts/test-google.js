// scripts/test-google.js
require('dotenv').config();
console.log('GOOGLE_APPLICATION_CREDENTIALS =', process.env.GOOGLE_APPLICATION_CREDENTIALS);

(async () => {
  try {
    const { LanguageServiceClient } = require('@google-cloud/language').v2;
    const client = new LanguageServiceClient();

    const text = 'ótima liderança e boa comunicação, mas salário abaixo do mercado';
    const [resp] = await client.analyzeSentiment({
      document: { content: text, type: 'PLAIN_TEXT' },
      encodingType: 'UTF8',
    });

    console.log('OK! documentSentiment =>', resp.documentSentiment);
  } catch (e) {
    console.error('TEST ERROR => code:', e?.code, '| message:', e?.message);
    console.error('details:', e?.details);
    process.exit(1);
  }
})();
