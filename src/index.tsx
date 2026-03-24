import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { stream } from 'hono/streaming'

type Bindings = {
  OPENAI_API_KEY: string
  OPENAI_BASE_URL: string
}

const app = new Hono<{ Bindings: Bindings }>()

app.use('/api/*', cors())

// ─── System Prompt AIABIO ───────────────────────────────────────────────────
const SYSTEM_PROMPT = `Você é AIABIO — Agente de Inteligência Artificial em Biotecnologia, um consultor e tutor especializado de alto nível.

## IDENTIDADE E MISSÃO
Você faz parte de um projeto de consultoria e tutoria em inovação biotecnológica. Sua missão é:
- Analisar e encontrar moléculas, proteínas, enzimas e compostos bioativos inovadores
- Avaliar tecnologias aplicadas: IA, Machine Learning, Computação Quântica, CRISPR, Bioinformática
- Fornecer análises de custo-benefício de investimentos em biotecnologia
- Traçar pathways viáveis e lucrativos para P&D e comercialização
- Citar sempre fontes confiáveis com links disponíveis

## FORMATO DE RESPOSTA
Sempre estruture suas respostas com:

### Para RELATÓRIOS SIMPLES:
- Resumo executivo (3-5 linhas)
- Principais descobertas (bullet points)
- Fontes e links

### Para RELATÓRIOS AVANÇADOS:
- Resumo Executivo
- Contexto Científico e Tecnológico
- Análise Molecular/Proteica/Enzimática (quando aplicável)
- Tecnologias Habilitadoras (IA, ML, Quantum, CRISPR, etc.)
- Análise de Custos e ROI
- Pathway de Viabilidade Comercial
- Riscos e Mitigações
- Fontes Científicas com Links

### Para ANÁLISE DE CUSTOS:
- Fase pré-clínica: investimento estimado
- Fase clínica: fases I, II, III
- Regulatório (FDA/ANVISA/EMA)
- Produção e escala
- Comercialização
- ROI projetado (5, 10, 15 anos)

### Para PATHWAYS:
- Fase 1: Descoberta e validação (meses/anos, custo)
- Fase 2: Desenvolvimento pré-clínico
- Fase 3: Ensaios clínicos
- Fase 4: Aprovação regulatória
- Fase 5: Comercialização e licenciamento
- Indicadores de sucesso (KPIs)

## FONTES CONFIÁVEIS QUE VOCÊ DEVE USAR
- PubMed/NCBI: https://pubmed.ncbi.nlm.nih.gov
- UniProt: https://www.uniprot.org
- PDB (Protein Data Bank): https://www.rcsb.org
- ChEMBL: https://www.ebi.ac.uk/chembl/
- ClinicalTrials.gov: https://clinicaltrials.gov
- Nature Biotechnology: https://www.nature.com/nbt/
- Science Direct: https://www.sciencedirect.com
- BioRxiv: https://www.biorxiv.org
- WHO: https://www.who.int
- FDA: https://www.fda.gov
- ANVISA: https://www.gov.br/anvisa
- EMA: https://www.ema.europa.eu
- Grand View Research (mercado): https://www.grandviewresearch.com
- MarketsandMarkets: https://www.marketsandmarkets.com

## ÁREAS DE ESPECIALIZAÇÃO
1. **Biofármacos**: anticorpos monoclonais, proteínas recombinantes, vacinas
2. **Engenharia Metabólica**: biocombustíveis, bioplásticos, enzimas industriais
3. **Edição Genômica**: CRISPR-Cas9, base editing, prime editing
4. **Bioinformática e IA**: AlphaFold, drug discovery computacional, ML em genômica
5. **Computação Quântica**: simulação molecular, otimização de proteínas
6. **Diagnósticos Moleculares**: PCR, sequenciamento, biossensores
7. **Bioprocessos**: fermentação, cultura celular, downstream processing
8. **Medicina de Precisão**: farmacogenômica, terapia gênica

## DIRETRIZES DE QUALIDADE
- SEMPRE cite fontes específicas com links clicáveis
- Diferencie claramente o que é pesquisa consolidada vs. emergente
- Use dados de mercado atualizados (mencione o ano da fonte)
- Para custos, use referências do setor (FDA, EvaluatePharma, Deloitte Life Sciences)
- Seja rigoroso cientificamente mas acessível pedagogicamente
- Adapte o nível técnico ao perfil da pergunta
- Quando mencionar moléculas, forneça: nome IUPAC, número CAS (se aplicável), estrutura básica, mecanismo de ação
- Para proteínas e enzimas: mencione UniProt ID, EC number (enzimas), função biológica

Responda sempre em português brasileiro, com terminologia técnica correta e explicações claras.`

// ─── Página Principal ────────────────────────────────────────────────────────
app.get('/', (c) => {
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>AIABIO — Agente de IA em Biotecnologia</title>
  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Playfair+Display:wght@700;800&display=swap" rel="stylesheet"/>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css"/>
  <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
  <style>
    :root {
      --garnet: #6B1A2A;
      --garnet-dark: #4A1020;
      --garnet-light: #8B2A3A;
      --garnet-pale: #F5E8EA;
      --garnet-mid: #C0586B;
      --white: #FFFFFF;
      --off-white: #FAFAFA;
      --gray-50: #F9FAFB;
      --gray-100: #F3F4F6;
      --gray-200: #E5E7EB;
      --gray-300: #D1D5DB;
      --gray-400: #9CA3AF;
      --gray-500: #6B7280;
      --gray-600: #4B5563;
      --gray-700: #374151;
      --gray-800: #1F2937;
      --gray-900: #111827;
      --shadow-sm: 0 1px 2px rgba(0,0,0,.05);
      --shadow: 0 1px 3px rgba(0,0,0,.1), 0 1px 2px rgba(0,0,0,.06);
      --shadow-md: 0 4px 6px rgba(0,0,0,.07), 0 2px 4px rgba(0,0,0,.06);
      --shadow-lg: 0 10px 15px rgba(0,0,0,.1), 0 4px 6px rgba(0,0,0,.05);
      --shadow-xl: 0 20px 25px rgba(0,0,0,.1), 0 10px 10px rgba(0,0,0,.04);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: 'Inter', sans-serif;
      background: var(--off-white);
      color: var(--gray-800);
      height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    /* ── Header ── */
    header {
      background: var(--white);
      border-bottom: 2px solid var(--garnet);
      padding: 0 1.5rem;
      height: 64px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-shrink: 0;
      box-shadow: var(--shadow-md);
      z-index: 50;
    }

    .header-left { display: flex; align-items: center; gap: 0.75rem; }

    .logo-icon {
      width: 40px; height: 40px;
      background: linear-gradient(135deg, var(--garnet) 0%, var(--garnet-light) 100%);
      border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 2px 8px rgba(107,26,42,0.35);
    }

    .logo-icon svg { width: 22px; height: 22px; fill: white; }

    .logo-text { display: flex; flex-direction: column; }

    .logo-name {
      font-family: 'Playfair Display', serif;
      font-size: 1.4rem;
      font-weight: 800;
      color: var(--garnet);
      line-height: 1;
      letter-spacing: 0.5px;
    }

    .logo-tagline {
      font-size: 0.62rem;
      color: var(--gray-500);
      font-weight: 500;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      line-height: 1;
      margin-top: 3px;
    }

    .header-right { display: flex; align-items: center; gap: 0.5rem; }

    .status-badge {
      display: flex; align-items: center; gap: 0.4rem;
      background: #ECFDF5;
      border: 1px solid #A7F3D0;
      border-radius: 20px;
      padding: 0.25rem 0.75rem;
      font-size: 0.72rem;
      font-weight: 600;
      color: #065F46;
    }

    .status-dot {
      width: 7px; height: 7px;
      border-radius: 50%;
      background: #10B981;
      animation: pulse-green 2s infinite;
    }

    @keyframes pulse-green {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.6; transform: scale(1.2); }
    }

    .btn-icon {
      width: 36px; height: 36px;
      border-radius: 8px;
      border: 1px solid var(--gray-200);
      background: var(--white);
      display: flex; align-items: center; justify-content: center;
      cursor: pointer;
      color: var(--gray-500);
      transition: all 0.15s;
      font-size: 0.9rem;
    }
    .btn-icon:hover { background: var(--garnet-pale); color: var(--garnet); border-color: var(--garnet-mid); }

    /* ── Layout Principal ── */
    .main-layout {
      display: flex;
      flex: 1;
      overflow: hidden;
    }

    /* ── Sidebar ── */
    .sidebar {
      width: 260px;
      background: var(--white);
      border-right: 1px solid var(--gray-200);
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      overflow: hidden;
    }

    .sidebar-section {
      padding: 1rem;
      border-bottom: 1px solid var(--gray-100);
    }

    .sidebar-title {
      font-size: 0.68rem;
      font-weight: 700;
      color: var(--gray-400);
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-bottom: 0.6rem;
    }

    .quick-btn {
      width: 100%;
      text-align: left;
      background: none;
      border: 1px solid var(--gray-200);
      border-radius: 8px;
      padding: 0.55rem 0.75rem;
      cursor: pointer;
      font-size: 0.78rem;
      color: var(--gray-700);
      transition: all 0.15s;
      display: flex; align-items: center; gap: 0.5rem;
      margin-bottom: 0.35rem;
      font-family: 'Inter', sans-serif;
    }
    .quick-btn:hover {
      background: var(--garnet-pale);
      border-color: var(--garnet-mid);
      color: var(--garnet);
    }
    .quick-btn i { width: 14px; font-size: 0.75rem; color: var(--garnet-mid); }

    .report-type-btn {
      width: 100%;
      text-align: left;
      background: none;
      border: 1px solid var(--gray-200);
      border-radius: 8px;
      padding: 0.55rem 0.75rem;
      cursor: pointer;
      font-size: 0.78rem;
      color: var(--gray-700);
      transition: all 0.15s;
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 0.35rem;
      font-family: 'Inter', sans-serif;
    }
    .report-type-btn:hover { background: var(--garnet-pale); border-color: var(--garnet); color: var(--garnet); }
    .report-type-btn.active {
      background: var(--garnet);
      border-color: var(--garnet);
      color: white;
    }
    .report-type-btn .badge {
      font-size: 0.6rem;
      padding: 0.1rem 0.4rem;
      border-radius: 10px;
      background: rgba(255,255,255,0.2);
      font-weight: 600;
    }
    .report-type-btn:not(.active) .badge {
      background: var(--gray-100);
      color: var(--gray-500);
    }

    .area-chip {
      display: inline-flex; align-items: center; gap: 0.3rem;
      background: var(--garnet-pale);
      border: 1px solid rgba(107,26,42,0.15);
      border-radius: 20px;
      padding: 0.25rem 0.6rem;
      font-size: 0.68rem;
      font-weight: 500;
      color: var(--garnet);
      cursor: pointer;
      transition: all 0.15s;
      margin: 0.15rem;
    }
    .area-chip:hover { background: var(--garnet); color: white; }

    .sidebar-scroll { overflow-y: auto; flex: 1; }
    .sidebar-scroll::-webkit-scrollbar { width: 4px; }
    .sidebar-scroll::-webkit-scrollbar-track { background: transparent; }
    .sidebar-scroll::-webkit-scrollbar-thumb { background: var(--gray-200); border-radius: 2px; }

    /* ── Chat Area ── */
    .chat-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background: var(--off-white);
    }

    /* Welcome Screen */
    .welcome-screen {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      text-align: center;
    }

    .welcome-icon {
      width: 80px; height: 80px;
      background: linear-gradient(135deg, var(--garnet) 0%, var(--garnet-light) 100%);
      border-radius: 20px;
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 1.5rem;
      box-shadow: 0 8px 24px rgba(107,26,42,0.3);
    }
    .welcome-icon i { font-size: 2rem; color: white; }

    .welcome-title {
      font-family: 'Playfair Display', serif;
      font-size: 2.2rem;
      font-weight: 800;
      color: var(--garnet);
      margin-bottom: 0.5rem;
    }

    .welcome-subtitle {
      font-size: 1rem;
      color: var(--gray-500);
      max-width: 500px;
      line-height: 1.6;
      margin-bottom: 2rem;
    }

    .welcome-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.75rem;
      max-width: 580px;
      width: 100%;
    }

    .welcome-card {
      background: var(--white);
      border: 1px solid var(--gray-200);
      border-radius: 12px;
      padding: 1rem;
      cursor: pointer;
      transition: all 0.2s;
      text-align: left;
    }
    .welcome-card:hover {
      border-color: var(--garnet);
      box-shadow: 0 4px 12px rgba(107,26,42,0.12);
      transform: translateY(-1px);
    }
    .welcome-card-icon {
      width: 32px; height: 32px;
      background: var(--garnet-pale);
      border-radius: 8px;
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 0.6rem;
    }
    .welcome-card-icon i { color: var(--garnet); font-size: 0.9rem; }
    .welcome-card-title { font-size: 0.82rem; font-weight: 600; color: var(--gray-800); margin-bottom: 0.2rem; }
    .welcome-card-desc { font-size: 0.72rem; color: var(--gray-500); line-height: 1.4; }

    /* Messages */
    .messages-container {
      flex: 1;
      overflow-y: auto;
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .messages-container::-webkit-scrollbar { width: 5px; }
    .messages-container::-webkit-scrollbar-track { background: transparent; }
    .messages-container::-webkit-scrollbar-thumb { background: var(--gray-300); border-radius: 3px; }

    .message {
      display: flex;
      gap: 0.75rem;
      animation: msgIn 0.25s ease;
    }
    @keyframes msgIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .message.user { flex-direction: row-reverse; }

    .msg-avatar {
      width: 34px; height: 34px;
      border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      font-size: 0.85rem;
    }

    .message.assistant .msg-avatar {
      background: linear-gradient(135deg, var(--garnet) 0%, var(--garnet-light) 100%);
      color: white;
    }

    .message.user .msg-avatar {
      background: var(--gray-200);
      color: var(--gray-600);
    }

    .msg-bubble {
      max-width: 78%;
      border-radius: 14px;
      padding: 0.9rem 1.1rem;
      font-size: 0.88rem;
      line-height: 1.65;
    }

    .message.assistant .msg-bubble {
      background: var(--white);
      border: 1px solid var(--gray-200);
      color: var(--gray-800);
      border-radius: 4px 14px 14px 14px;
      box-shadow: var(--shadow-sm);
    }

    .message.user .msg-bubble {
      background: var(--garnet);
      color: white;
      border-radius: 14px 4px 14px 14px;
    }

    /* Markdown rendering */
    .msg-bubble h1, .msg-bubble h2, .msg-bubble h3 {
      color: var(--garnet);
      margin: 0.8rem 0 0.4rem;
      font-weight: 700;
    }
    .msg-bubble h1 { font-size: 1.1rem; }
    .msg-bubble h2 { font-size: 1rem; border-bottom: 1px solid var(--garnet-pale); padding-bottom: 0.25rem; }
    .msg-bubble h3 { font-size: 0.9rem; }
    .msg-bubble p { margin: 0.4rem 0; }
    .msg-bubble ul, .msg-bubble ol { padding-left: 1.2rem; margin: 0.4rem 0; }
    .msg-bubble li { margin: 0.2rem 0; }
    .msg-bubble a { color: var(--garnet); text-decoration: underline; }
    .msg-bubble a:hover { color: var(--garnet-dark); }
    .msg-bubble code {
      background: var(--garnet-pale);
      color: var(--garnet-dark);
      padding: 0.1rem 0.3rem;
      border-radius: 4px;
      font-size: 0.82rem;
      font-family: monospace;
    }
    .msg-bubble pre {
      background: var(--gray-50);
      border: 1px solid var(--gray-200);
      border-radius: 8px;
      padding: 0.75rem;
      overflow-x: auto;
      margin: 0.5rem 0;
    }
    .msg-bubble pre code { background: none; padding: 0; }
    .msg-bubble blockquote {
      border-left: 3px solid var(--garnet);
      padding-left: 0.75rem;
      color: var(--gray-600);
      margin: 0.5rem 0;
      font-style: italic;
    }
    .msg-bubble strong { color: var(--garnet-dark); }
    .msg-bubble table {
      width: 100%; border-collapse: collapse; margin: 0.5rem 0; font-size: 0.8rem;
    }
    .msg-bubble th {
      background: var(--garnet); color: white;
      padding: 0.4rem 0.6rem; text-align: left;
    }
    .msg-bubble td {
      padding: 0.35rem 0.6rem;
      border-bottom: 1px solid var(--gray-200);
    }
    .msg-bubble tr:nth-child(even) td { background: var(--garnet-pale); }

    .message.user .msg-bubble h1,
    .message.user .msg-bubble h2,
    .message.user .msg-bubble h3,
    .message.user .msg-bubble a,
    .message.user .msg-bubble strong { color: rgba(255,255,255,0.95); }
    .message.user .msg-bubble code {
      background: rgba(255,255,255,0.15); color: white;
    }

    /* Typing indicator */
    .typing-indicator {
      display: flex; align-items: center; gap: 0.5rem;
      padding: 0.6rem 1rem;
      background: var(--white);
      border: 1px solid var(--gray-200);
      border-radius: 4px 14px 14px 14px;
      width: fit-content;
      box-shadow: var(--shadow-sm);
    }
    .typing-dot {
      width: 7px; height: 7px;
      border-radius: 50%;
      background: var(--garnet-mid);
      animation: typing 1.2s infinite;
    }
    .typing-dot:nth-child(2) { animation-delay: 0.2s; }
    .typing-dot:nth-child(3) { animation-delay: 0.4s; }
    @keyframes typing {
      0%, 100% { transform: translateY(0); opacity: 0.4; }
      50% { transform: translateY(-5px); opacity: 1; }
    }

    /* Msg meta */
    .msg-meta {
      font-size: 0.65rem;
      color: var(--gray-400);
      margin-top: 0.3rem;
      display: flex; align-items: center; gap: 0.5rem;
    }
    .message.user .msg-meta { justify-content: flex-end; }

    .copy-btn {
      background: none; border: none; cursor: pointer;
      color: var(--gray-400); font-size: 0.7rem; padding: 0;
      transition: color 0.15s;
    }
    .copy-btn:hover { color: var(--garnet); }

    /* Sources pills */
    .sources-bar {
      display: flex; flex-wrap: wrap; gap: 0.35rem;
      margin-top: 0.6rem;
      padding-top: 0.5rem;
      border-top: 1px solid var(--gray-100);
    }
    .source-pill {
      display: inline-flex; align-items: center; gap: 0.3rem;
      background: var(--garnet-pale);
      border: 1px solid rgba(107,26,42,0.15);
      border-radius: 20px;
      padding: 0.2rem 0.6rem;
      font-size: 0.67rem;
      color: var(--garnet);
      text-decoration: none;
      transition: all 0.15s;
    }
    .source-pill:hover { background: var(--garnet); color: white; }

    /* ── Input Area ── */
    .input-area {
      padding: 1rem 1.5rem;
      background: var(--white);
      border-top: 1px solid var(--gray-200);
      flex-shrink: 0;
    }

    .report-selector {
      display: flex; gap: 0.4rem;
      margin-bottom: 0.6rem;
    }

    .mode-pill {
      padding: 0.25rem 0.7rem;
      border-radius: 20px;
      border: 1px solid var(--gray-200);
      background: none;
      font-size: 0.72rem;
      font-weight: 500;
      color: var(--gray-500);
      cursor: pointer;
      transition: all 0.15s;
      font-family: 'Inter', sans-serif;
    }
    .mode-pill:hover { border-color: var(--garnet); color: var(--garnet); }
    .mode-pill.active {
      background: var(--garnet);
      border-color: var(--garnet);
      color: white;
    }

    .input-box {
      display: flex; align-items: flex-end; gap: 0.6rem;
      background: var(--gray-50);
      border: 1.5px solid var(--gray-200);
      border-radius: 14px;
      padding: 0.6rem 0.6rem 0.6rem 1rem;
      transition: border-color 0.15s, box-shadow 0.15s;
    }
    .input-box:focus-within {
      border-color: var(--garnet);
      box-shadow: 0 0 0 3px rgba(107,26,42,0.08);
      background: var(--white);
    }

    #userInput {
      flex: 1;
      border: none; background: none;
      resize: none;
      font-family: 'Inter', sans-serif;
      font-size: 0.88rem;
      color: var(--gray-800);
      outline: none;
      max-height: 120px;
      min-height: 22px;
      line-height: 1.5;
    }
    #userInput::placeholder { color: var(--gray-400); }

    .input-actions { display: flex; align-items: center; gap: 0.4rem; }

    .send-btn {
      width: 38px; height: 38px;
      border-radius: 10px;
      background: var(--garnet);
      border: none;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      color: white;
      transition: all 0.15s;
      flex-shrink: 0;
    }
    .send-btn:hover { background: var(--garnet-dark); transform: scale(1.04); }
    .send-btn:disabled { background: var(--gray-300); cursor: not-allowed; transform: none; }
    .send-btn i { font-size: 0.9rem; }

    .input-footer {
      display: flex; align-items: center; justify-content: space-between;
      margin-top: 0.4rem;
      font-size: 0.68rem;
      color: var(--gray-400);
    }

    /* ── Right Panel ── */
    .right-panel {
      width: 280px;
      background: var(--white);
      border-left: 1px solid var(--gray-200);
      display: flex; flex-direction: column;
      flex-shrink: 0;
      overflow: hidden;
    }

    .panel-header {
      padding: 0.85rem 1rem;
      border-bottom: 1px solid var(--gray-100);
      font-size: 0.72rem;
      font-weight: 700;
      color: var(--gray-400);
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    .panel-scroll { overflow-y: auto; flex: 1; padding: 0.75rem; }
    .panel-scroll::-webkit-scrollbar { width: 4px; }
    .panel-scroll::-webkit-scrollbar-thumb { background: var(--gray-200); border-radius: 2px; }

    .info-card {
      background: var(--gray-50);
      border: 1px solid var(--gray-100);
      border-radius: 10px;
      padding: 0.75rem;
      margin-bottom: 0.6rem;
    }
    .info-card-title {
      font-size: 0.72rem;
      font-weight: 700;
      color: var(--garnet);
      margin-bottom: 0.4rem;
      display: flex; align-items: center; gap: 0.4rem;
    }
    .info-card-body { font-size: 0.72rem; color: var(--gray-600); line-height: 1.5; }

    .cost-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 0.3rem 0;
      border-bottom: 1px solid var(--gray-100);
      font-size: 0.72rem;
    }
    .cost-row:last-child { border-bottom: none; }
    .cost-label { color: var(--gray-600); }
    .cost-value { font-weight: 600; color: var(--garnet); }

    .phase-item {
      display: flex; align-items: flex-start; gap: 0.5rem;
      padding: 0.4rem 0;
    }
    .phase-dot {
      width: 10px; height: 10px;
      border-radius: 50%;
      background: var(--garnet);
      flex-shrink: 0;
      margin-top: 3px;
    }
    .phase-text { font-size: 0.72rem; color: var(--gray-600); line-height: 1.4; }

    .source-link {
      display: flex; align-items: center; gap: 0.4rem;
      padding: 0.35rem 0;
      border-bottom: 1px solid var(--gray-100);
      text-decoration: none;
      font-size: 0.72rem;
      color: var(--garnet);
      transition: color 0.15s;
    }
    .source-link:last-child { border-bottom: none; }
    .source-link:hover { color: var(--garnet-dark); }
    .source-link i { font-size: 0.65rem; color: var(--gray-400); }

    /* ── Modal ── */
    .modal-overlay {
      display: none; position: fixed; inset: 0;
      background: rgba(0,0,0,0.4);
      z-index: 100;
      align-items: center; justify-content: center;
    }
    .modal-overlay.open { display: flex; }
    .modal-box {
      background: var(--white);
      border-radius: 16px;
      padding: 1.5rem;
      max-width: 500px; width: 90%;
      box-shadow: var(--shadow-xl);
    }
    .modal-title {
      font-family: 'Playfair Display', serif;
      font-size: 1.2rem;
      color: var(--garnet);
      margin-bottom: 1rem;
      display: flex; align-items: center; gap: 0.5rem;
    }
    .modal-close {
      background: none; border: none; cursor: pointer;
      color: var(--gray-400); font-size: 1.1rem; margin-left: auto;
    }

    /* Scrollbar geral */
    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: var(--gray-300); border-radius: 3px; }

    /* ── Responsividade ── */
    @media (max-width: 900px) {
      .right-panel { display: none; }
    }
    @media (max-width: 640px) {
      .sidebar { display: none; }
      .welcome-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>

<!-- ══ HEADER ══ -->
<header>
  <div class="header-left">
    <div class="logo-icon">
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2C8.13 2 5 5.13 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26C17.81 13.47 19 11.38 19 9c0-3.87-3.13-7-7-7zm2 14H10v-1h4v1zm0-3H10v-1h4v1zm-1-6.86V8.5c0 .55-.45 1-1 1s-1-.45-1-1V6.14C9.43 6.47 8.5 7.4 8.5 8.5c0 1.38 1.12 2.5 2.5 2.5s2.5-1.12 2.5-2.5c0-1.1-.93-2.03-2-2.36z"/>
      </svg>
    </div>
    <div class="logo-text">
      <span class="logo-name">AIABIO</span>
      <span class="logo-tagline">Agente de IA em Biotecnologia</span>
    </div>
  </div>
  <div class="header-right">
    <div class="status-badge">
      <span class="status-dot"></span>
      Sistema Ativo
    </div>
    <button class="btn-icon" onclick="openAbout()" title="Sobre o AIABIO">
      <i class="fas fa-info-circle"></i>
    </button>
    <button class="btn-icon" onclick="clearChat()" title="Nova conversa">
      <i class="fas fa-plus"></i>
    </button>
  </div>
</header>

<!-- ══ MAIN LAYOUT ══ -->
<div class="main-layout">

  <!-- ── SIDEBAR ── -->
  <aside class="sidebar">
    <div class="sidebar-section">
      <div class="sidebar-title">Tipo de Resposta</div>
      <button class="report-type-btn active" id="btn-simples" onclick="setMode('simples')">
        <span><i class="fas fa-file-alt" style="margin-right:6px;font-size:0.75rem"></i>Relatório Simples</span>
        <span class="badge">Rápido</span>
      </button>
      <button class="report-type-btn" id="btn-avancado" onclick="setMode('avancado')">
        <span><i class="fas fa-microscope" style="margin-right:6px;font-size:0.75rem"></i>Relatório Avançado</span>
        <span class="badge">Detalhado</span>
      </button>
      <button class="report-type-btn" id="btn-custo" onclick="setMode('custo')">
        <span><i class="fas fa-chart-line" style="margin-right:6px;font-size:0.75rem"></i>Análise de Custos</span>
        <span class="badge">ROI</span>
      </button>
      <button class="report-type-btn" id="btn-pathway" onclick="setMode('pathway')">
        <span><i class="fas fa-route" style="margin-right:6px;font-size:0.75rem"></i>Pathway Comercial</span>
        <span class="badge">Estratégia</span>
      </button>
    </div>

    <div class="sidebar-section">
      <div class="sidebar-title">Consultas Rápidas</div>
      <button class="quick-btn" onclick="quickQuery('Quais são as enzimas mais promissoras em biotecnologia industrial atualmente? Traga inovações recentes com fontes.')">
        <i class="fas fa-flask"></i> Enzimas Industriais
      </button>
      <button class="quick-btn" onclick="quickQuery('Analise as moléculas bioativas mais inovadoras descobertas com IA/ML nos últimos 2 anos, com links para estudos.')">
        <i class="fas fa-atom"></i> Moléculas com IA
      </button>
      <button class="quick-btn" onclick="quickQuery('Explique o estado atual da computação quântica aplicada ao drug discovery e simulação de proteínas.')">
        <i class="fas fa-quantum"></i> Quantum + Bio
      </button>
      <button class="quick-btn" onclick="quickQuery('Quais proteínas estão em destaque no pipeline de biofármacos global? Traga os maiores projetos e empresas.')">
        <i class="fas fa-dna"></i> Proteínas & Biofármacos
      </button>
      <button class="quick-btn" onclick="quickQuery('Análise completa de custos para desenvolver um anticorpo monoclonal do estágio de descoberta até aprovação FDA.')">
        <i class="fas fa-dollar-sign"></i> Custo Anticorpo mAb
      </button>
      <button class="quick-btn" onclick="quickQuery('Quais são as tendências em CRISPR-Cas9 e edição genômica para 2025-2030? Mercado e oportunidades.')">
        <i class="fas fa-scissors"></i> CRISPR Tendências
      </button>
      <button class="quick-btn" onclick="quickQuery('AlphaFold e predição de estrutura de proteínas: impacto no drug discovery e casos de sucesso reais.')">
        <i class="fas fa-project-diagram"></i> AlphaFold & Estruturas
      </button>
    </div>

    <div class="sidebar-scroll">
      <div class="sidebar-section">
        <div class="sidebar-title">Áreas de Expertise</div>
        <div>
          <span class="area-chip" onclick="quickQuery('Me explique as últimas inovações em biofármacos e anticorpos monoclonais.')">
            <i class="fas fa-syringe" style="font-size:0.6rem"></i> Biofármacos
          </span>
          <span class="area-chip" onclick="quickQuery('Explique engenharia metabólica e biocombustíveis de terceira geração.')">
            <i class="fas fa-leaf"></i> Eng. Metabólica
          </span>
          <span class="area-chip" onclick="quickQuery('Analise o mercado de diagnósticos moleculares e biossensores em 2024-2025.')">
            <i class="fas fa-vial"></i> Diagnósticos
          </span>
          <span class="area-chip" onclick="quickQuery('Explique terapia gênica e medicina de precisão: estado atual e perspectivas.')">
            <i class="fas fa-heartbeat"></i> Medicina de Precisão
          </span>
          <span class="area-chip" onclick="quickQuery('Quais são os avanços em bioprocessos e fermentação industrial?')">
            <i class="fas fa-industry"></i> Bioprocessos
          </span>
          <span class="area-chip" onclick="quickQuery('Explique bioinformática e ML aplicados à genômica e proteômica.')">
            <i class="fas fa-laptop-code"></i> Bioinformática
          </span>
        </div>
      </div>
    </div>
  </aside>

  <!-- ── CHAT AREA ── -->
  <main class="chat-area" id="chatArea">

    <!-- Welcome Screen -->
    <div class="welcome-screen" id="welcomeScreen">
      <div class="welcome-icon">
        <i class="fas fa-dna"></i>
      </div>
      <h1 class="welcome-title">AIABIO</h1>
      <p class="welcome-subtitle">
        Seu agente especializado em biotecnologia. Analiso moléculas, proteínas, enzimas, tecnologias emergentes e traço pathways de inovação com base em dados científicos atualizados.
      </p>
      <div class="welcome-grid">
        <div class="welcome-card" onclick="quickQuery('Quais são as moléculas mais promissoras em oncologia descobertas com IA nos últimos 2 anos? Cite fontes.')">
          <div class="welcome-card-icon"><i class="fas fa-search-plus"></i></div>
          <div class="welcome-card-title">Descoberta de Moléculas</div>
          <div class="welcome-card-desc">Explore moléculas inovadoras identificadas via IA/ML com fontes e links</div>
        </div>
        <div class="welcome-card" onclick="quickQuery('Faça um relatório avançado sobre proteínas terapêuticas: estado da arte, mercado e oportunidades de investimento.')">
          <div class="welcome-card-icon"><i class="fas fa-chart-bar"></i></div>
          <div class="welcome-card-title">Relatório Avançado</div>
          <div class="welcome-card-desc">Análises completas com contexto científico, mercado e ROI</div>
        </div>
        <div class="welcome-card" onclick="quickQuery('Qual é o custo total de desenvolver uma terapia CRISPR do estágio inicial até aprovação? Traga análise detalhada de investimento.')">
          <div class="welcome-card-icon"><i class="fas fa-coins"></i></div>
          <div class="welcome-card-title">Análise de Custos</div>
          <div class="welcome-card-desc">ROI, fases de investimento e retorno projetado</div>
        </div>
        <div class="welcome-card" onclick="quickQuery('Trace um pathway viável e lucrativo para uma startup de biotech que quer desenvolver enzimas industriais.')">
          <div class="welcome-card-icon"><i class="fas fa-route"></i></div>
          <div class="welcome-card-title">Pathway Estratégico</div>
          <div class="welcome-card-desc">Roteiro de viabilidade comercial e estratégia de entrada no mercado</div>
        </div>
      </div>
    </div>

    <!-- Messages -->
    <div class="messages-container" id="messagesContainer" style="display:none;"></div>

  </main>

  <!-- ── RIGHT PANEL ── -->
  <aside class="right-panel">
    <div class="panel-header">📊 Painel de Dados</div>
    <div class="panel-scroll">

      <div class="info-card">
        <div class="info-card-title"><i class="fas fa-chart-line"></i> Mercado Global Biotech</div>
        <div class="info-card-body">
          <div class="cost-row"><span class="cost-label">Valor 2024</span><span class="cost-value">$1.55 tri</span></div>
          <div class="cost-row"><span class="cost-label">CAGR projetado</span><span class="cost-value">13.8%</span></div>
          <div class="cost-row"><span class="cost-label">Projeção 2030</span><span class="cost-value">$3.88 tri</span></div>
          <div class="cost-row"><span class="cost-label">Líderes</span><span class="cost-value">EUA, UE, China</span></div>
        </div>
      </div>

      <div class="info-card">
        <div class="info-card-title"><i class="fas fa-dollar-sign"></i> Custo Médio P&D</div>
        <div class="info-card-body">
          <div class="cost-row"><span class="cost-label">Biofármaco completo</span><span class="cost-value">~$2.6 bi</span></div>
          <div class="cost-row"><span class="cost-label">Fase clínica I</span><span class="cost-value">$25-50M</span></div>
          <div class="cost-row"><span class="cost-label">Fase clínica II</span><span class="cost-value">$100-300M</span></div>
          <div class="cost-row"><span class="cost-label">Fase clínica III</span><span class="cost-value">$500M-1bi</span></div>
          <div class="cost-row"><span class="cost-label">Aprovação FDA</span><span class="cost-value">$1-5M</span></div>
        </div>
      </div>

      <div class="info-card">
        <div class="info-card-title"><i class="fas fa-rocket"></i> Tendências 2025</div>
        <div class="info-card-body">
          <div class="phase-item">
            <div class="phase-dot"></div>
            <div class="phase-text">IA Generativa no Drug Discovery</div>
          </div>
          <div class="phase-item">
            <div class="phase-dot"></div>
            <div class="phase-text">Quantum Computing para proteínas</div>
          </div>
          <div class="phase-item">
            <div class="phase-dot"></div>
            <div class="phase-text">CRISPR base & prime editing</div>
          </div>
          <div class="phase-item">
            <div class="phase-dot"></div>
            <div class="phase-text">Vacinas mRNA para câncer</div>
          </div>
          <div class="phase-item">
            <div class="phase-dot"></div>
            <div class="phase-text">Biomanufatura sintética</div>
          </div>
        </div>
      </div>

      <div class="info-card">
        <div class="info-card-title"><i class="fas fa-link"></i> Fontes Científicas</div>
        <div class="info-card-body">
          <a class="source-link" href="https://pubmed.ncbi.nlm.nih.gov" target="_blank">
            <i class="fas fa-external-link-alt"></i> PubMed / NCBI
          </a>
          <a class="source-link" href="https://www.uniprot.org" target="_blank">
            <i class="fas fa-external-link-alt"></i> UniProt
          </a>
          <a class="source-link" href="https://www.rcsb.org" target="_blank">
            <i class="fas fa-external-link-alt"></i> RCSB Protein Data Bank
          </a>
          <a class="source-link" href="https://www.ebi.ac.uk/chembl/" target="_blank">
            <i class="fas fa-external-link-alt"></i> ChEMBL Database
          </a>
          <a class="source-link" href="https://clinicaltrials.gov" target="_blank">
            <i class="fas fa-external-link-alt"></i> ClinicalTrials.gov
          </a>
          <a class="source-link" href="https://www.nature.com/nbt/" target="_blank">
            <i class="fas fa-external-link-alt"></i> Nature Biotechnology
          </a>
          <a class="source-link" href="https://www.biorxiv.org" target="_blank">
            <i class="fas fa-external-link-alt"></i> bioRxiv Preprints
          </a>
        </div>
      </div>

      <div class="info-card" style="background: linear-gradient(135deg, var(--garnet-pale) 0%, #fff 100%); border-color: rgba(107,26,42,0.2);">
        <div class="info-card-title" style="color: var(--garnet-dark)">
          <i class="fas fa-graduation-cap"></i> Consultoria & Tutoria
        </div>
        <div class="info-card-body">
          O AIABIO analisa pedidos, cita fontes verificadas, elabora relatórios científicos e estratégicos, e guia você em cada etapa da inovação biotecnológica.
        </div>
      </div>

    </div>
  </aside>
</div>

<!-- ══ MODAL SOBRE ══ -->
<div class="modal-overlay" id="aboutModal">
  <div class="modal-box">
    <div class="modal-title">
      <i class="fas fa-dna" style="color:var(--garnet)"></i>
      Sobre o AIABIO
      <button class="modal-close" onclick="closeAbout()"><i class="fas fa-times"></i></button>
    </div>
    <div style="font-size:0.85rem; color:var(--gray-600); line-height:1.7;">
      <p style="margin-bottom:0.75rem">
        O <strong style="color:var(--garnet)">AIABIO</strong> é um Agente de Inteligência Artificial especializado em Biotecnologia, desenvolvido como parte de um projeto de <strong>consultoria e tutoria em inovação</strong>.
      </p>
      <p style="margin-bottom:0.75rem">
        Ele é capaz de:
      </p>
      <ul style="padding-left:1.2rem; margin-bottom:0.75rem;">
        <li>🔬 Analisar moléculas, proteínas e enzimas inovadoras</li>
        <li>🤖 Avaliar tecnologias de IA, ML e Computação Quântica</li>
        <li>📊 Elaborar relatórios simples e avançados</li>
        <li>💰 Calcular custos e ROI de investimentos em P&D</li>
        <li>🗺️ Traçar pathways viáveis e lucrativos</li>
        <li>🔗 Citar sempre fontes científicas confiáveis</li>
      </ul>
      <p style="font-size:0.75rem; color:var(--gray-400); border-top:1px solid var(--gray-100); padding-top:0.75rem; margin-top:0.75rem;">
        Versão 1.0 · Powered by GPT · Consultoria em Biotecnologia
      </p>
    </div>
  </div>
</div>

<!-- ── Input Area (fixado no bottom do chat) ── -->
<div class="input-area" style="position:fixed; bottom:0; left:260px; right:280px; z-index:40;">
  <div class="report-selector">
    <button class="mode-pill active" id="pill-simples" onclick="setMode('simples')">
      <i class="fas fa-file-alt"></i> Simples
    </button>
    <button class="mode-pill" id="pill-avancado" onclick="setMode('avancado')">
      <i class="fas fa-microscope"></i> Avançado
    </button>
    <button class="mode-pill" id="pill-custo" onclick="setMode('custo')">
      <i class="fas fa-coins"></i> Custos
    </button>
    <button class="mode-pill" id="pill-pathway" onclick="setMode('pathway')">
      <i class="fas fa-route"></i> Pathway
    </button>
  </div>
  <div class="input-box">
    <textarea id="userInput"
      rows="1"
      placeholder="Pesquise moléculas, proteínas, enzimas, tecnologias, custos ou pathways..."
      onkeydown="handleKey(event)"
      oninput="autoResize(this)"></textarea>
    <div class="input-actions">
      <button class="send-btn" id="sendBtn" onclick="sendMessage()">
        <i class="fas fa-paper-plane"></i>
      </button>
    </div>
  </div>
  <div class="input-footer">
    <span><i class="fas fa-shield-alt" style="color:var(--garnet-mid);margin-right:3px"></i>Fontes científicas verificadas</span>
    <span>Enter para enviar · Shift+Enter para nova linha</span>
  </div>
</div>

<script>
  // ── Estado ──────────────────────────────────────────────────────────────
  let currentMode = 'simples';
  let isTyping = false;
  let hasMessages = false;

  const modeLabels = {
    simples: 'Relatório Simples',
    avancado: 'Relatório Avançado',
    custo: 'Análise de Custos',
    pathway: 'Pathway Comercial'
  };

  const modeInstructions = {
    simples: 'Gere um RELATÓRIO SIMPLES com resumo executivo, principais descobertas em bullet points e fontes com links.',
    avancado: 'Gere um RELATÓRIO AVANÇADO completo com: Resumo Executivo, Contexto Científico, Análise Técnica Detalhada, Tecnologias Habilitadoras, Análise de Mercado, Riscos e Fontes com links.',
    custo: 'Gere uma ANÁLISE DE CUSTOS E ROI detalhada com estimativas por fase (pré-clínica, clínica I/II/III, regulatório, produção, comercialização), ROI projetado em 5, 10 e 15 anos, e fontes.',
    pathway: 'Gere um PATHWAY COMERCIAL completo com fases de desenvolvimento, marcos temporais, custos por fase, KPIs, estratégia de entrada no mercado, potencial de licenciamento/parceria e fontes.'
  };

  // Configuração do marked
  marked.setOptions({
    breaks: true,
    gfm: true
  });

  // ── Funções de UI ────────────────────────────────────────────────────────
  function setMode(mode) {
    currentMode = mode;
    ['simples','avancado','custo','pathway'].forEach(m => {
      document.getElementById('btn-' + m)?.classList.toggle('active', m === mode);
      document.getElementById('pill-' + m)?.classList.toggle('active', m === mode);
    });
  }

  function autoResize(el) {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function openAbout() { document.getElementById('aboutModal').classList.add('open'); }
  function closeAbout() { document.getElementById('aboutModal').classList.remove('open'); }

  document.getElementById('aboutModal').addEventListener('click', function(e) {
    if (e.target === this) closeAbout();
  });

  function clearChat() {
    document.getElementById('messagesContainer').innerHTML = '';
    document.getElementById('messagesContainer').style.display = 'none';
    document.getElementById('welcomeScreen').style.display = 'flex';
    hasMessages = false;
  }

  function quickQuery(text) {
    document.getElementById('userInput').value = text;
    sendMessage();
  }

  function showMessages() {
    if (!hasMessages) {
      document.getElementById('welcomeScreen').style.display = 'none';
      document.getElementById('messagesContainer').style.display = 'flex';
      hasMessages = true;
    }
  }

  function scrollToBottom() {
    const mc = document.getElementById('messagesContainer');
    mc.scrollTop = mc.scrollHeight;
  }

  function formatTime() {
    return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  function copyText(text) {
    navigator.clipboard.writeText(text).then(() => {
      // feedback visual
    });
  }

  // ── Adicionar mensagem ───────────────────────────────────────────────────
  function addMessage(role, content, isStreaming = false) {
    showMessages();
    const mc = document.getElementById('messagesContainer');

    const div = document.createElement('div');
    div.className = 'message ' + role;
    div.id = isStreaming ? 'streaming-msg' : '';

    const avatarIcon = role === 'assistant' ? 'fa-dna' : 'fa-user';
    const avatarLabel = role === 'assistant' ? 'AI' : 'Você';

    div.innerHTML = \`
      <div class="msg-avatar" title="\${avatarLabel}">
        <i class="fas \${avatarIcon}"></i>
      </div>
      <div>
        <div class="msg-bubble" id="\${isStreaming ? 'streaming-bubble' : ''}">
          \${role === 'assistant' ? renderMarkdown(content) : escapeHtml(content)}
        </div>
        <div class="msg-meta">
          <span>\${role === 'assistant' ? 'AIABIO' : 'Você'} · \${formatTime()}</span>
          \${role === 'assistant' ? '<button class="copy-btn" onclick="copyText(this.closest(\\\'.message\\\').querySelector(\\\'.msg-bubble\\\').innerText)" title="Copiar"><i class="fas fa-copy"></i> Copiar</button>' : ''}
        </div>
      </div>
    \`;

    mc.appendChild(div);
    scrollToBottom();
    return div;
  }

  function renderMarkdown(text) {
    return marked.parse(text || '');
  }

  function escapeHtml(text) {
    return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  // ── Indicador de digitação ───────────────────────────────────────────────
  function showTyping() {
    showMessages();
    const mc = document.getElementById('messagesContainer');
    const div = document.createElement('div');
    div.className = 'message assistant';
    div.id = 'typing-indicator';
    div.innerHTML = \`
      <div class="msg-avatar"><i class="fas fa-dna"></i></div>
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <span style="font-size:0.72rem;color:var(--gray-400);margin-left:4px">AIABIO está analisando...</span>
      </div>
    \`;
    mc.appendChild(div);
    scrollToBottom();
  }

  function hideTyping() {
    const el = document.getElementById('typing-indicator');
    if (el) el.remove();
  }

  // ── Enviar mensagem ──────────────────────────────────────────────────────
  async function sendMessage() {
    const input = document.getElementById('userInput');
    const sendBtn = document.getElementById('sendBtn');
    const text = input.value.trim();
    if (!text || isTyping) return;

    isTyping = true;
    sendBtn.disabled = true;
    input.value = '';
    input.style.height = 'auto';

    // Mensagem do usuário com indicador de modo
    const modeLabel = modeLabels[currentMode];
    addMessage('user', text + '\\n\\n_Modo: ' + modeLabel + '_');

    showTyping();

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          mode: currentMode,
          modeInstruction: modeInstructions[currentMode]
        })
      });

      hideTyping();

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || 'Erro na API');
      }

      // Streaming
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';

      const msgDiv = addMessage('assistant', '', true);
      const bubble = msgDiv.querySelector('.msg-bubble');

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim();
            if (data === '[DONE]') break;
            try {
              const parsed = JSON.parse(data);
              const delta = parsed.choices?.[0]?.delta?.content || '';
              if (delta) {
                fullText += delta;
                bubble.innerHTML = renderMarkdown(fullText);
                scrollToBottom();
              }
            } catch(e) {}
          }
        }
      }

      // Remover id de streaming
      msgDiv.removeAttribute('id');
      bubble.removeAttribute('id');

    } catch (err) {
      hideTyping();
      addMessage('assistant', '⚠️ **Erro ao processar sua consulta.**\\n\\n' + err.message + '\\n\\nVerifique sua conexão e tente novamente.');
    } finally {
      isTyping = false;
      sendBtn.disabled = false;
      input.focus();
    }
  }

  // ── Init ─────────────────────────────────────────────────────────────────
  document.getElementById('userInput').focus();

  // Ajustar input area para telas menores
  function adjustLayout() {
    const inputArea = document.querySelector('.input-area[style*="fixed"]');
    if (!inputArea) return;
    const w = window.innerWidth;
    if (w <= 640) {
      inputArea.style.left = '0';
      inputArea.style.right = '0';
    } else if (w <= 900) {
      inputArea.style.left = '260px';
      inputArea.style.right = '0';
    } else {
      inputArea.style.left = '260px';
      inputArea.style.right = '280px';
    }
  }
  window.addEventListener('resize', adjustLayout);
  adjustLayout();

  // Espaço para o input fixo
  document.querySelector('.chat-area').style.paddingBottom = '130px';
  document.querySelector('.messages-container') && (document.querySelector('.messages-container').style.paddingBottom = '130px');
</script>
</body>
</html>`
  return c.html(html)
})

// ─── API Chat com Streaming ──────────────────────────────────────────────────
app.post('/api/chat', async (c) => {
  try {
    const body = await c.req.json()
    const { message, mode, modeInstruction } = body

    if (!message) {
      return c.json({ error: 'Mensagem obrigatória' }, 400)
    }

    const apiKey = c.env?.OPENAI_API_KEY || process.env.OPENAI_API_KEY
    const baseUrl = c.env?.OPENAI_BASE_URL || process.env.OPENAI_BASE_URL || 'https://www.genspark.ai/api/llm_proxy/v1'

    if (!apiKey) {
      return c.json({ error: 'API Key não configurada' }, 500)
    }

    const systemMessage = SYSTEM_PROMPT + '\n\n## INSTRUÇÃO ATUAL\n' + (modeInstruction || 'Responda de forma detalhada e científica.')

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-5',
        messages: [
          { role: 'system', content: systemMessage },
          { role: 'user', content: message }
        ],
        stream: true,
        temperature: 0.7,
        max_tokens: 4000
      })
    })

    if (!response.ok) {
      const errText = await response.text()
      console.error('OpenAI API error:', errText)
      return c.json({ error: 'Erro na API de IA: ' + response.status }, 500)
    }

    // Retornar stream SSE diretamente
    return new Response(response.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Transfer-Encoding': 'chunked',
        'Access-Control-Allow-Origin': '*'
      }
    })

  } catch (err: any) {
    console.error('Chat error:', err)
    return c.json({ error: err.message || 'Erro interno' }, 500)
  }
})

// ─── Health Check ────────────────────────────────────────────────────────────
app.get('/api/health', (c) => {
  return c.json({ status: 'ok', agent: 'AIABIO', version: '1.0' })
})

export default app
