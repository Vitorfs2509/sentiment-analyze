# Sentiment Service (Offboarding)

API que recebe respostas do formulário de offboarding e devolve:
- **results[]** por pergunta → `score` (-1..+1), `magnitude` (≥0) e `label` (negative/neutral/positive)
- **overall** (média geral)

## 1) Requisitos
- Node.js ≥ 18 (com npm)

## 2) Instalação
```bash
git clone <URL_DO_REPO> sentiment-service
cd sentiment-service
npm i

3) Ambiente
Já existe um .env no projeto. Para rodar em mock (recomendado):

ini
Copiar código
USE_MOCK=true
PORT=5050
Em produção (Google): USE_MOCK=false e configure GOOGLE_APPLICATION_CREDENTIALS para o caminho da sua chave JSON.

4) Rodar (mock)

bash
Copiar código
node src/index.js <- rodar isso no terminal A
# saída esperada:
# Sentiment service on http://localhost:5050

5) Teste rápido (cURL)
bash
Copiar código <- Rodar isso no terminal B
curl -s -X POST http://localhost:5050/sentiment/analyze \
  -H "Content-Type: application/json" \
  -d '{"items":[
    {"sectionId":"sal_benef","sectionName":"Salário & Benefícios","questionId":"q_salario","questionText":"O salário te agradava?","answerText":"PIOR SALÁRIO DO MUNDO!!!"},
    {"sectionId":"gestao","sectionName":"Gestão","questionId":"q_motivo","questionText":"O que influenciou sua saída?","answerText":"gestão abusiva e assédio"}
  ]}'

6) Teste rápido (PowerShell – Windows)
powershell
Copiar código
$bodyObj = @{
  items = @(
    @{ sectionId='sal_benef'; sectionName='Salário & Benefícios'; questionId='q_salario'; questionText='O salário te agradava?'; answerText='Salário excelente' },
    @{ sectionId='gestao';    sectionName='Gestão';               questionId='q_motivo';  questionText='O que influenciou sua saída?'; answerText='gestão abusiva e assédio' }
  )
}
$body = $bodyObj | ConvertTo-Json -Depth 5
Invoke-RestMethod -Uri http://localhost:5050/sentiment/analyze -Method POST -ContentType 'application/json' -Body $body | ConvertTo-Json -Depth 5


7) Dashboard (opcional)
Abra  demo-V2.html no navegador (se precisar, use a extensão Live Server no VS Code).