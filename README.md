# Live Caption Studio for vMix

Aplicacao desktop para **geracao automatica de legendas ao vivo** em transmissoes feitas no [vMix](https://www.vmix.com/). Captura audio em tempo real, transcreve com IA (OpenAI Whisper) e envia o texto automaticamente para um campo de texto ou GT Title do vMix via API HTTP.

> Status: **v1** (Windows-first). Microfone e dispositivos de entrada suportados; captura de audio do sistema (loopback) e transcricao local estao preparadas na arquitetura para a **v2**.

---

## Sumario

- [Visao geral](#visao-geral)
- [Stack tecnologica](#stack-tecnologica)
- [Arquitetura](#arquitetura)
- [Fluxo de dados](#fluxo-de-dados)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Camada de servicos](#camada-de-servicos)
- [Pre-requisitos](#pre-requisitos)
- [Instalacao e execucao](#instalacao-e-execucao)
- [Configuracao (OpenAI e vMix)](#configuracao-openai-e-vmix)
- [Como funciona a transcricao em "tempo real"](#como-funciona-a-transcricao-em-tempo-real)
- [Roadmap v2](#roadmap-v2)

---

## Visao geral

O Live Caption Studio resolve um problema comum em transmissoes ao vivo: exibir legendas automaticas sincronizadas, sem operador digitando manualmente. O fluxo e:

1. Captura de audio (microfone / dispositivo de entrada).
2. Segmentacao por silencio (VAD) para formar "frases".
3. Transcricao via OpenAI Whisper API.
4. Pos-processamento (capitalizacao, pontuacao, remocao de repeticoes).
5. Envio automatico ao vMix (`SetText`), atualizando um campo de texto ou GT Title.
6. Preview ao vivo + historico das ultimas 20 legendas.

---

## Stack tecnologica

| Camada           | Tecnologia                                            |
| ---------------- | ----------------------------------------------------- |
| Frontend         | React 18, TypeScript, Vite, TailwindCSS               |
| Desktop          | Tauri 2 (Rust)                                        |
| Estado global    | Context API + hooks customizados                      |
| Transcricao      | OpenAI Whisper API (`/v1/audio/transcriptions`)       |
| Integracao       | API HTTP do vMix (Web Controller)                     |
| Persistencia     | Tauri Store (desktop) / localStorage (dev no browser) |

### Decisao sobre o "backend local"

O stack pedia "Backend Local: Node.js". Na pratica, o Tauri usa **Rust** no nucleo nativo. A logica de negocio (transcricao, integracao, orquestracao) foi implementada na **camada de servicos TypeScript**, mantendo o nucleo Rust enxuto (apenas o que precisa de acesso nativo: captura de audio do sistema e persistencia). A arquitetura em servicos desacoplados permite, se necessario, extrair essa logica para um **sidecar Node.js** futuramente sem reescrever a UI.

---

## Arquitetura

Arquitetura em camadas com Services Pattern, inversao de dependencia (interfaces para provedores) e estado global via Context API.

```
UI (React)  ->  Context API  ->  Hooks  ->  Services  ->  (OpenAI | vMix | Nucleo Rust)
```

- **Services Pattern**: cada responsabilidade isolada em um servico (`AudioCaptureService`, `TranscriptionService`, `VmixService`, `SettingsService`), orquestrados pelo `CaptionPipeline`.
- **Hooks customizados**: adaptam o estado dos contextos para a UI (`useAudioCapture`, `useTranscription`, `useVmix`, `useSettings`, `useCaptionHistory`).
- **Context API**: `SettingsContext` (configuracoes) e `AppContext` (status + legendas), com um unico `CaptionPipeline` como fonte da verdade.
- **Inversao de dependencia (SOLID)**: `ITranscriptionProvider` e `IAudioSource` permitem trocar implementacoes (nuvem <-> local, microfone <-> loopback) sem afetar o pipeline.

---

## Fluxo de dados

```
Fonte de audio (mic)
   | PCM continuo (Float32, 16kHz)
   v
AudioCaptureService  --(volume RMS)-->  Medidor de volume
   |
   v
CaptionPipeline
   | acumula PCM
   v
SpeechSegmenter (VAD por energia)
   | fecha segmento ao detectar silencio/fim de frase
   v
TranscriptionService --> WhisperApiProvider --> OpenAI Whisper API
   | texto bruto
   v
textProcessing (capitalizacao, pontuacao, dedup)
   | frase final
   v
VmixService.updateCaption(text) --> vMix HTTP (SetText)
   |
   v
Preview ao vivo + Historico (ultimas 20)
```

Exemplo de pos-processamento:

```
Entrada: "entao pessoal hoje nos vamos falar sobre producao audiovisual"
Saida:   "Entao pessoal, hoje vamos falar sobre producao audiovisual."
```

---

## Estrutura de pastas

```
src/
├── components/   # UI reutilizavel: StatusCard, StatusBadge, VolumeMeter,
│                 #   DeviceSelector, CaptionPreview, HistoryList
├── pages/        # DashboardPage, SettingsPage
├── services/     # Logica de negocio (Services Pattern)
│   ├── AudioCaptureService.ts
│   ├── TranscriptionService.ts
│   ├── VmixService.ts
│   ├── SettingsService.ts
│   ├── CaptionPipeline.ts        # orquestrador
│   ├── audio/                    # IAudioSource: microfone + loopback (stub)
│   └── transcription/            # ITranscriptionProvider: Whisper API + local (stub)
├── hooks/        # useAudioCapture, useTranscription, useVmix, useSettings, useCaptionHistory
├── context/      # SettingsContext, AppContext (status + legendas)
├── types/        # Tipagem completa: audio, transcription, vmix, settings, caption
├── utils/        # textProcessing, wavEncoder, vad, eventBus, storage, logger
├── App.tsx       # layout + roteamento
└── main.tsx      # arvore de providers

src-tauri/        # nucleo Rust (Tauri 2)
├── src/
│   ├── lib.rs    # registro de comandos + plugins
│   └── audio.rs  # comandos de loopback do sistema (STUB v1)
├── Cargo.toml
└── tauri.conf.json
```

---

## Camada de servicos

| Servico                | Responsabilidade                                                                 |
| ---------------------- | -------------------------------------------------------------------------------- |
| `AudioCaptureService`  | Fachada sobre `IAudioSource`; lista dispositivos, inicia/encerra captura.        |
| `TranscriptionService` | Codifica WAV, envia ao provedor de IA, aplica pos-processamento.                 |
| `VmixService`          | `testConnection`, `getStatus`, `setTextField`, `setGtTitle`, `updateCaption`.    |
| `SettingsService`      | Carrega/valida/persiste configuracoes; API key guardada separadamente.           |
| `OverlayBroadcastService` | Envia legendas ao servidor WebSocket para a pagina `/overlay`.              |
| `CaptionPipeline`      | Orquestra audio -> VAD -> IA -> [Modulo A e/ou B] -> historico.          |

### Dois modulos de saida

| Modulo | Nome | Como funciona |
| ------ | ---- | ------------- |
| **A** | GT Title (API vMix) | `VmixService.updateCaption(text)` via HTTP `SetText` |
| **B** | Overlay Web (Browser Source) | Pagina `/overlay` + servidor WebSocket (porta 3001) |

Configure em **Configuracoes → Modo de saida**: GT Title, Overlay Web ou **Ambos**.

**Modulo B — setup no vMix:**
1. Rode `npm run dev:all` (Vite + servidor overlay).
2. Copie a URL exibida em Configuracoes (ex.: `http://192.168.1.10:1420/overlay`).
3. vMix → Add Input → Browser → cole a URL (1920×1080).
4. Se fundo verde: aplique **Color Key** na cor configurada (#00FF00).
5. Posicione o input na camada Overlay acima do programa.

A funcao central do Modulo A:

```ts
vmixService.updateCaption(text); // roteia para campo de texto OU GT Title conforme config
```

---

## Pre-requisitos

- **Node.js** 18+ e npm
- **Rust** + toolchain do Tauri (para rodar/empacotar o app desktop) - veja https://tauri.app/start/prerequisites/
- Uma **OpenAI API Key** (https://platform.openai.com/api-keys)
- **vMix** rodando com o **Web Controller** habilitado (Settings -> Web Controller)

---

## Instalacao e execucao

```bash
# 1. Instalar dependencias do frontend
npm install

# 2. Rodar frontend + servidor overlay (recomendado para Modulo B)
npm run dev:all      # Vite :1420 + overlay server :3001

# 2b. Rodar apenas o frontend
npm run dev          # http://localhost:1420

# 2c. Rodar apenas o servidor overlay
npm run server:dev   # http://localhost:3001

# 3. Rodar o app desktop completo (Tauri) - requer Rust instalado
npm run tauri:dev

# 4. Build de producao (frontend)
npm run build

# 5. Empacotar o app desktop
npm run tauri:build

# 6. Verificacao de tipos
npm run typecheck
```

> **Icones do Tauri**: o empacotamento (`tauri:build`) precisa dos icones referenciados em `src-tauri/tauri.conf.json`. Gere-os a partir de um PNG quadrado com:
> ```bash
> npm run tauri icon caminho/para/logo.png
> ```

> **CORS no modo navegador**: no `npm run dev` (browser), chamadas a OpenAI/vMix podem ser bloqueadas por CORS. Use `npm run tauri:dev` para o comportamento real do app desktop, onde nao ha essa restricao.

---

## Configuracao (OpenAI e vMix)

Abra a tela **Configuracoes** no app:

### OpenAI / IA
- **API Key**: sua chave `sk-...` (armazenada localmente, separada das demais configs).
- **Idioma de transcricao**: ex. Portugues (`pt`).
- **Modelo de IA**: `whisper-1` (padrao), `gpt-4o-transcribe` ou `gpt-4o-mini-transcribe`.

### vMix
- **Endereco IP / Porta**: padrao `127.0.0.1:8088` (Web Controller do vMix).
- **Input**: numero ou nome do input alvo.
- **Tipo de campo**: "Campo de texto" ou "GT Title".
- **Nome do campo (SelectedName)**: ex. `Headline.Text`.
- Botao **Testar conexao** valida o acesso e lista os inputs detectados.

### Exibicao
- **Intervalo de atualizacao (ms)**: throttle entre envios ao vMix.
- **Max. caracteres por linha**: quebra automatica das legendas.

A integracao usa a API HTTP do vMix:

```
GET http://IP:PORT/api                                  # status + inputs (XML)
GET http://IP:PORT/api/?Function=SetText&Input=<input>&SelectedName=<campo>&Value=<texto>
```

---

## Como funciona a transcricao em "tempo real"

A Whisper API e **batch** (nao streaming). Para simular tempo real com baixa latencia:

1. O audio e capturado continuamente em PCM (16 kHz, mono).
2. Um **VAD por energia** (`SpeechSegmenter`) acumula amostras enquanto ha fala.
3. Quando detecta **silencio prolongado** (fim de frase) ou atinge a **duracao maxima** de segmento, fecha o trecho.
4. O segmento (WAV) e enviado ao Whisper; as chamadas sao **serializadas em fila** para preservar a ordem das frases.
5. O texto retornado passa pelo pos-processamento e e enviado ao vMix respeitando o intervalo minimo configurado.

Parametros do VAD ficam em [`src/utils/vad.ts`](src/utils/vad.ts) (limiar de energia, duracao de silencio, duracao maxima do segmento).

---

## Roadmap v2

A arquitetura ja esta preparada para:

- **Traducao simultanea** PT -> EN e EN -> PT (`ITranslationProvider` plugavel no pipeline).
- **Multiplos idiomas** simultaneos.
- **Transcricao local** com Faster-Whisper (`FasterWhisperLocalProvider` ja stubado, mesmo contrato).
- **Captura de audio do sistema** (loopback WASAPI) via core Rust (`src-tauri/src/audio.rs`).
- **Exportacao SRT / TXT** (`IExporter`).
- **Controle por voz** e **automacao de comandos do vMix** (via o `eventBus` do `CaptionPipeline`).
- **Geracao automatica de Lower Thirds**.

---

## Licenca

Projeto de uso interno / educacional. Ajuste conforme necessario.
