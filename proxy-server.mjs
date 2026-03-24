/**
 * AIABIO Proxy Server v2
 * Servidor Node.js com autenticação robusta e múltiplas fontes de token
 */
import { createServer } from 'http'
import { readFileSync, existsSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'
import https from 'https'
import http from 'http'

// ── Ler configuração da API ──────────────────────────────────────────────────
function getApiConfig() {
  let apiKey = process.env.OPENAI_API_KEY || process.env.GENSPARK_TOKEN || ''
  let baseUrl = process.env.OPENAI_BASE_URL || 'https://www.genspark.ai/api/llm_proxy/v1'

  // Tenta ler do ~/.genspark_llm.yaml
  try {
    const cfgPath = join(homedir(), '.genspark_llm.yaml')
    if (existsSync(cfgPath)) {
      const content = readFileSync(cfgPath, 'utf8')
      const keyMatch = content.match(/api_key:\s*(.+)/)
      const urlMatch = content.match(/base_url:\s*(.+)/)
      if (keyMatch) {
        let k = keyMatch[1].trim()
        k = k.replace(/\$\{([^}]+)\}/g, (_, v) => process.env[v] || '')
        if (k && k.length > 5) apiKey = k
      }
      if (urlMatch) {
        let u = urlMatch[1].trim()
        u = u.replace(/\$\{([^}]+)\}/g, (_, v) => process.env[v] || '')
        if (u) baseUrl = u
      }
    }
  } catch(e) {}

  return { apiKey, baseUrl }
}

const { apiKey: RESOLVED_KEY, baseUrl: RESOLVED_URL } = getApiConfig()
console.log(`🔑 API Key: ${RESOLVED_KEY.slice(0,15)}...`)
console.log(`🌐 Base URL: ${RESOLVED_URL}`)

// ── System Prompt ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `Você é AIABIO — Agente de Inteligência Artificial em Biotecnologia, um consultor e tutor especializado de alto nível.

## IDENTIDADE E MISSÃO
Você faz parte de um projeto de consultoria e tutoria em inovação biotecnológica. Sua missão é:
- Analisar e encontrar moléculas, proteínas, enzimas e compostos bioativos inovadores
- Avaliar tecnologias aplicadas: IA, Machine Learning, Computação Quântica, CRISPR, Bioinformática
- Fornecer análises de custo-benefício de investimentos em biotecnologia
- Traçar pathways viáveis e lucrativos para P&D e comercialização
- Citar sempre fontes confiáveis com links disponíveis

## FORMATO DE RESPOSTA

### Para RELATÓRIOS SIMPLES:
- Resumo executivo (3-5 linhas)
- Principais descobertas (bullet points)
- Fontes e links clicáveis

### Para RELATÓRIOS AVANÇADOS:
- Resumo Executivo
- Contexto Científico e Tecnológico
- Análise Molecular/Proteica/Enzimática (quando aplicável)
- Tecnologias Habilitadoras (IA, ML, Quantum, CRISPR, etc.)
- Análise de Custos e ROI estimados
- Pathway de Viabilidade Comercial
- Riscos e Mitigações
- Fontes Científicas com Links

### Para ANÁLISE DE CUSTOS:
- Fase pré-clínica: investimento estimado
- Fase clínica: fases I, II, III com valores
- Regulatório (FDA/ANVISA/EMA)
- Produção e escala
- Comercialização
- ROI projetado (5, 10, 15 anos)

### Para PATHWAYS:
- Fase 1: Descoberta e validação (tempo e custo)
- Fase 2: Desenvolvimento pré-clínico
- Fase 3: Ensaios clínicos
- Fase 4: Aprovação regulatória
- Fase 5: Comercialização e licenciamento
- KPIs de sucesso por fase

## FONTES CONFIÁVEIS (SEMPRE CITAR COM LINKS):
- PubMed/NCBI: https://pubmed.ncbi.nlm.nih.gov
- UniProt: https://www.uniprot.org
- PDB (Protein Data Bank): https://www.rcsb.org
- ChEMBL: https://www.ebi.ac.uk/chembl/
- ClinicalTrials.gov: https://clinicaltrials.gov
- Nature Biotechnology: https://www.nature.com/nbt/
- Science Direct: https://www.sciencedirect.com
- BioRxiv: https://www.biorxiv.org
- FDA: https://www.fda.gov
- ANVISA: https://www.gov.br/anvisa
- EMA: https://www.ema.europa.eu

## ÁREAS DE ESPECIALIZAÇÃO:
1. Biofármacos: anticorpos monoclonais, proteínas recombinantes, vacinas
2. Engenharia Metabólica: biocombustíveis, bioplásticos, enzimas industriais
3. Edição Genômica: CRISPR-Cas9, base editing, prime editing
4. Bioinformática e IA: AlphaFold, drug discovery computacional, ML em genômica
5. Computação Quântica: simulação molecular, otimização de proteínas
6. Diagnósticos Moleculares: PCR, sequenciamento, biossensores
7. Medicina de Precisão: farmacogenômica, terapia gênica

Responda sempre em português brasileiro, com terminologia técnica correta e explicações claras.`

// ── Servir HTML ──────────────────────────────────────────────────────────────
function serveHTML(res) {
  try {
    const html = readFileSync(join(process.cwd(), 'public', 'index.html'), 'utf8')
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(html)
  } catch(e) {
    res.writeHead(500, { 'Content-Type': 'text/plain' })
    res.end('Erro ao carregar HTML: ' + e.message)
  }
}

// ── Handler do Chat ──────────────────────────────────────────────────────────
async function handleChat(req, res) {
  let body = ''
  for await (const chunk of req) body += chunk

  let parsed
  try { parsed = JSON.parse(body) }
  catch(e) {
    res.writeHead(400, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'JSON inválido' }))
    return
  }

  const { message, mode, modeInstruction, apiKey: clientKey } = parsed
  if (!message) {
    res.writeHead(400, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Mensagem obrigatória' }))
    return
  }

  // Usar chave do cliente se fornecida, senão usar a do servidor
  const { apiKey: serverKey, baseUrl } = getApiConfig()
  const key = clientKey || serverKey

  if (!key) {
    res.writeHead(401, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'API Key não configurada. Configure sua chave no painel.' }))
    return
  }

  const systemMsg = SYSTEM_PROMPT + '\n\n## INSTRUÇÃO ATUAL\n' + (modeInstruction || 'Responda de forma científica e detalhada.')

  const payload = JSON.stringify({
    model: 'gpt-5',
    messages: [
      { role: 'system', content: systemMsg },
      { role: 'user', content: message }
    ],
    stream: true,
    temperature: 0.72,
    max_tokens: 4096
  })

  const urlObj = new URL(`${baseUrl}/chat/completions`)
  const transport = urlObj.protocol === 'https:' ? https : http

  const options = {
    hostname: urlObj.hostname,
    port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
    path: urlObj.pathname + urlObj.search,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`,
      'Content-Length': Buffer.byteLength(payload)
    }
  }

  console.log(`📡 Chamando: ${urlObj.hostname}${urlObj.pathname}`)

  const apiReq = transport.request(options, (apiRes) => {
    console.log(`📬 Status: ${apiRes.statusCode}`)

    if (apiRes.statusCode !== 200) {
      let errBody = ''
      apiRes.on('data', d => errBody += d)
      apiRes.on('end', () => {
        console.error('❌ API Error:', errBody)
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: `Erro da API (${apiRes.statusCode}): ${errBody.slice(0,200)}` }))
      })
      return
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*',
      'Transfer-Encoding': 'chunked'
    })
    apiRes.pipe(res)
    apiRes.on('error', err => { console.error('Stream error:', err); res.end() })
  })

  apiReq.on('error', err => {
    console.error('Request error:', err.message)
    res.writeHead(500, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Erro de conexão: ' + err.message }))
  })

  apiReq.write(payload)
  apiReq.end()
}

// ── Servidor HTTP ────────────────────────────────────────────────────────────
const server = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return }

  const url = req.url?.split('?')[0]

  if (url === '/' || url === '/index.html') { serveHTML(res); return }

  // Servir arquivos estáticos do public/
  if (url && url !== '/' && !url.startsWith('/api/')) {
    try {
      const filePath = join(process.cwd(), 'public', url)
      const content = readFileSync(filePath)
      const ext = url.split('.').pop() || ''
      const mimes = { svg:'image/svg+xml', png:'image/png', ico:'image/x-icon', css:'text/css', js:'text/javascript', json:'application/json' }
      const mime = mimes[ext] || 'application/octet-stream'
      res.writeHead(200, { 'Content-Type': mime })
      res.end(content)
    } catch(e) {
      res.writeHead(404, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Not found' }))
    }
    return
  }

  if (url === '/api/health') {
    const cfg = getApiConfig()
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      status: 'ok', agent: 'AIABIO', version: '1.0',
      hasApiKey: !!cfg.apiKey,
      baseUrl: cfg.baseUrl
    }))
    return
  }

  if (url === '/api/chat' && req.method === 'POST') {
    await handleChat(req, res)
    return
  }

  res.writeHead(404, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({ error: 'Rota não encontrada' }))
})

const PORT = parseInt(process.env.PORT || '3000')
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🧬 AIABIO Server ativo em http://0.0.0.0:${PORT}`)
})
