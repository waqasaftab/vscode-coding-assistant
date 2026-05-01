# AI Coding Assistant — VS Code Extension
### Complete Guide: Description · Folder Structure · Installation

---

## What Is This?

AI Coding Assistant is a VS Code extension that turns your editor into a full AI-powered
software development environment using **locally running Ollama models** (no cloud, no API keys,
fully private). It does not just answer questions — it actively manages your entire project
through a structured Software Development Lifecycle (SDLC) and maintains a **persistent
Knowledge Graph** of every file, function, class, and inter-file relationship in your codebase,
so the AI never loses context, even across sessions or after restarting VS Code.

---

## Core Features

| Feature | Description |
|---|---|
| **Local Ollama Models** | Connects to your local Ollama server, lists all installed models, lets you switch models from a dropdown |
| **SDLC Methodologies** | Choose from Agile, Waterfall, Scrum, or Kanban — each has guided phases, objectives, and deliverables |
| **Persistent Knowledge Graph** | Indexes all source files (TS, JS, Python, Java, Go, C#, Rust, Ruby, PHP) into a JSON graph of functions, classes, imports, and call relationships. Survives restarts. |
| **Context-Aware AI** | Every message to the AI includes: current SDLC phase + project requirements + knowledge graph summary + currently open file |
| **Auto Code Writing** | AI responses with `// FILE: path/to/file.ext` markers are automatically extracted and written to your workspace |
| **Streaming Responses** | Token-by-token streaming rendered in real time in the chat panel |
| **File Watcher** | Knowledge graph updates automatically (2-second debounce) when you save any source file |
| **Project State** | Project name, description, requirements, tech stack, and architecture are persisted and included in every AI context |

---

## Folder Structure

```
vscode-coding-assistant/              ← Extension root
│
├── package.json                      ← Extension manifest (commands, keybindings, config schema)
├── tsconfig.json                     ← TypeScript compiler config
├── webpack.config.js                 ← Webpack bundler config (bundles to dist/extension.js)
├── .vscodeignore                     ← Files excluded from VSIX package
│
├── src/                              ← All TypeScript source code
│   │
│   ├── extension.ts                  ← Extension entry point
│   │                                    - Registers commands (openChat, rebuildKnowledgeGraph,
│   │                                      showKnowledgeGraph, newProject, exportProject)
│   │                                    - Creates status bar item
│   │                                    - Triggers initial knowledge graph build
│   │                                    - Wires together all services
│   │
│   ├── panels/
│   │   └── ChatPanel.ts              ← VS Code Webview panel (the entire UI)
│   │                                    - Embeds full HTML/CSS/JS chat interface
│   │                                    - Model selector dropdown
│   │                                    - SDLC selector + phase progress bar
│   │                                    - Chat message rendering with Markdown + syntax highlighting
│   │                                    - Streaming token display
│   │                                    - File-written notifications with clickable links
│   │                                    - Knowledge graph stats sidebar
│   │
│   ├── services/
│   │   ├── OllamaService.ts          ← Ollama HTTP API client
│   │   │                                - GET  /api/tags   → list installed models
│   │   │                                - POST /api/chat   → streaming chat (newline-delimited JSON)
│   │   │                                - POST /api/pull   → pull a new model with progress
│   │   │                                - Health check (isRunning)
│   │   │                                - Works with http:// and https:// Ollama servers
│   │   │
│   │   ├── KnowledgeGraphService.ts  ← THE BRAIN — persistent code knowledge graph
│   │   │                                - Parses: TypeScript, JavaScript, Python, Java, Go
│   │   │                                - Extracts: functions, classes, imports, exports, variables
│   │   │                                - Builds edges: imports→, calls→, extends→
│   │   │                                - Watches filesystem for changes (auto-incremental updates)
│   │   │                                - Saves to: .ai-assistant/knowledge-graph.json
│   │   │                                - getContextSummary() → rich context string for AI prompts
│   │   │                                - addGeneratedFile() → registers AI-written files immediately
│   │   │
│   │   ├── SDLCService.ts            ← SDLC phase manager
│   │   │                                - Holds the active SDLC definition (Agile/Waterfall/Scrum/Kanban)
│   │   │                                - Tracks current phase, completed phases, phase artifacts
│   │   │                                - advancePhase() / goToPhase()
│   │   │                                - getProgress() → percentage, phase count
│   │   │                                - buildContextString() → SDLC context for AI prompts
│   │   │                                - getSystemPrompt() → full methodology-aware system prompt
│   │   │
│   │   ├── ProjectManager.ts         ← Project state persistence
│   │   │                                - Stores: name, description, tech stack, requirements,
│   │   │                                  architecture, target audience, SDLC state
│   │   │                                - Saves to: .ai-assistant/project-state.json
│   │   │                                - extractAndUpdateFromConversation() → auto-detects
│   │   │                                  tech stack and project name from AI responses
│   │   │                                - getSummary() → formatted project context string
│   │   │
│   │   └── CodeGenerator.ts          ← AI orchestration layer
│   │                                    - Assembles the full context for each AI call:
│   │                                        1. SDLC system prompt
│   │                                        2. Project summary
│   │                                        3. Knowledge graph summary
│   │                                        4. Currently open file context
│   │                                        5. Last 20 chat messages
│   │                                        6. User message
│   │                                    - Calls OllamaService with streaming
│   │                                    - Extracts code blocks (// FILE: path pattern)
│   │                                    - Writes files to workspace (asks before overwrite)
│   │                                    - Opens newly written files in editor
│   │                                    - Updates knowledge graph with generated files
│   │
│   └── sdlc/
│       ├── types.ts                  ← Shared TypeScript interfaces
│       │                                - SDLCType, SDLCPhase, SDLCState, SDLCDefinition
│       │                                - ProjectState, ProjectRequirement, PhaseData
│       │
│       ├── AgileSDLC.ts              ← Agile methodology definition
│       │                                Phases: Product Vision → Sprint Planning →
│       │                                        Sprint Execution → Sprint Review → Release
│       │
│       ├── WaterfallSDLC.ts          ← Waterfall methodology definition
│       │                                Phases: Requirements → System Design → Implementation
│       │                                        → Testing → Deployment → Maintenance
│       │
│       ├── ScrumSDLC.ts              ← Scrum framework definition
│       │                                Phases: Product Backlog → Sprint Planning →
│       │                                        Daily Scrum → Sprint Review → Retrospective → Release
│       │
│       └── KanbanSDLC.ts             ← Kanban methodology definition
│                                        Phases: Backlog Setup → Continuous Flow → Review & Improve
│
├── dist/                             ← Webpack output (created by npm run build)
│   └── extension.js                  ← Single bundled file loaded by VS Code
│
└── .ai-assistant/                    ← Created automatically in your WORKSPACE (not extension)
    ├── knowledge-graph.json          ← Full code knowledge graph (all files, functions, edges)
    └── project-state.json            ← Project requirements, SDLC state, tech stack, architecture
```

---

## How the Knowledge Graph Works

When you open a workspace, the extension scans all source files and builds a graph stored at
`.ai-assistant/knowledge-graph.json`. This file contains:

```json
{
  "projectDescription": "E-commerce platform",
  "techStack": ["TypeScript", "React", "PostgreSQL"],
  "architecture": "Layered MVC with REST API",
  "requirements": ["User auth", "Product catalog", "Shopping cart"],
  "nodes": {
    "src/services/AuthService.ts": {
      "functions": [
        { "name": "login", "params": ["email", "password"], "isExported": true },
        { "name": "verifyToken", "params": ["token"], "isAsync": true }
      ],
      "classes": [{ "name": "AuthService", "methods": ["login", "logout", "verifyToken"] }],
      "imports": [{ "source": "./UserRepository", "imports": ["UserRepository"] }]
    }
  },
  "edges": [
    { "from": "src/routes/auth.ts", "to": "src/services/AuthService.ts", "type": "imports", "symbol": "AuthService" },
    { "from": "src/services/AuthService.ts", "to": "src/repositories/UserRepository.ts", "type": "calls", "symbol": "findByEmail" }
  ]
}
```

Every AI prompt automatically includes a summary of this graph, so the model always knows:
- What files exist and what they contain
- Which functions call which other functions
- What the project requirements and architecture are
- What SDLC phase you are in and what has been completed

---

## How the AI Generates Code

Tell the AI what to build in plain language. It responds with code blocks tagged with file paths:

```
I'll implement the authentication service for you.

```typescript
// FILE: src/services/AuthService.ts
import { UserRepository } from './UserRepository';

export class AuthService {
  async login(email: string, password: string): Promise<string> {
    // implementation...
  }
}
```

```typescript
// FILE: src/services/AuthService.test.ts
describe('AuthService', () => {
  it('should login successfully', async () => {
    // tests...
  });
});
```
```

The extension automatically:
1. Extracts both code blocks
2. Creates the directories if needed
3. Writes `src/services/AuthService.ts` and `src/services/AuthService.test.ts`
4. Opens both files in the editor
5. Registers them in the knowledge graph immediately

---

## Prerequisites

| Requirement | Version | Purpose |
|---|---|---|
| **VS Code** | 1.85 or later | The IDE this extension runs in |
| **Node.js** | 18 or later | Required to build the extension |
| **npm** | 9 or later | Package manager (comes with Node.js) |
| **Ollama** | Latest | Local LLM server |
| **At least one Ollama model** | — | The AI brain (see model recommendations below) |

---

## Install Ollama & Download a Model

### 1 — Install Ollama

Go to https://ollama.com and download the installer for your OS, then run it.

Verify it works:
```bash
ollama --version
```

### 2 — Pull a model (choose one)

| Model | Command | RAM needed | Best for |
|---|---|---|---|
| Mistral 7B (recommended) | `ollama pull mistral` | 8 GB | General coding, fast |
| CodeLlama 13B | `ollama pull codellama:13b` | 16 GB | Code generation focus |
| DeepSeek Coder 6.7B | `ollama pull deepseek-coder` | 8 GB | Code-specialized, fast |
| Llama 3.1 8B | `ollama pull llama3.1` | 10 GB | Strong reasoning |
| Qwen2.5 Coder 7B | `ollama pull qwen2.5-coder` | 8 GB | Excellent code quality |

```bash
# Example — pull Mistral
ollama pull mistral

# Verify it downloaded
ollama list
```

### 3 — Start Ollama server

```bash
ollama serve
```

Leave this terminal open (or it runs as a background service on Mac/Windows automatically).
The server listens at http://localhost:11434.

---

## Install the Extension

### Option A — Developer Mode (recommended for development)

```bash
# 1. Clone or copy the extension folder to your machine
cd vscode-coding-assistant

# 2. Install dependencies
npm install

# 3. Build the extension
npm run build

# 4. Open the extension folder in VS Code
code .

# 5. Press F5  →  a new "Extension Development Host" VS Code window opens
#    The AI Coding Assistant panel opens automatically
```

### Option B — Package as VSIX and install permanently

```bash
# 1. Install the VS Code extension packaging tool (one-time)
npm install -g @vscode/vsce

# 2. Build and package
cd vscode-coding-assistant
npm install
npm run build
vsce package

# This creates:  ai-coding-assistant-0.1.0.vsix

# 3. Install the VSIX into VS Code
#    In VS Code: Ctrl+Shift+P → "Extensions: Install from VSIX..." → select the .vsix file
#    Or from terminal:
code --install-extension ai-coding-assistant-0.1.0.vsix

# 4. Restart VS Code
```

---

## First-Time Setup in VS Code

After the extension loads:

1. **Check the status bar** — you'll see `🤖 AI Assistant` at the bottom right. Click it to open the chat panel.

2. **Shortcut** — `Ctrl+Shift+A` (Windows/Linux) or `Cmd+Shift+A` (Mac) opens the chat panel from anywhere.

3. **Select your model** — in the sidebar, open the "Ollama Model" dropdown and choose your downloaded model (e.g. `mistral`).

4. **Choose SDLC** — select your preferred methodology: Agile, Waterfall, Scrum, or Kanban.

5. **Open a project folder** — `File → Open Folder` — the extension indexes it automatically.

6. **Start chatting** — describe what you want to build. The AI will guide you through the selected SDLC phases.

---

## Configuration Settings

Access via `File → Preferences → Settings → search "AI Assistant"` or edit `settings.json`:

```json
{
  "aiAssistant.ollamaUrl": "http://localhost:11434",
  "aiAssistant.defaultModel": "mistral",
  "aiAssistant.defaultSDLC": "agile",
  "aiAssistant.autoUpdateKnowledgeGraph": true,
  "aiAssistant.knowledgeGraphMaxFiles": 500,
  "aiAssistant.streamResponses": true
}
```

| Setting | Default | Description |
|---|---|---|
| `ollamaUrl` | `http://localhost:11434` | Change if Ollama runs on a different port or remote machine |
| `defaultModel` | `""` | Pre-select a model on startup |
| `defaultSDLC` | `agile` | Which methodology to start with |
| `autoUpdateKnowledgeGraph` | `true` | Watch files and update graph on save |
| `knowledgeGraphMaxFiles` | `500` | Cap indexing for very large repos |
| `streamResponses` | `true` | Show tokens as they arrive vs. wait for full response |

---

## Available Commands

Open the Command Palette (`Ctrl+Shift+P`) and type "AI Assistant":

| Command | Description |
|---|---|
| `AI Assistant: Open Chat` | Open the chat panel |
| `AI Assistant: Rebuild Knowledge Graph` | Re-index all workspace files from scratch |
| `AI Assistant: Show Knowledge Graph Summary` | Print the full graph to the Output panel |
| `AI Assistant: Start New Project` | Reset project state and start fresh |
| `AI Assistant: Export Project State` | Open a JSON view of the complete project + graph |

---

## Typical Workflow Example

```
You:  I want to build a REST API for a todo app using Express and TypeScript
      with PostgreSQL. Users should be able to create accounts and manage todos.

AI:   [Agile — Product Vision phase]
      Great! Let me help you plan this with Agile.

      Tech Stack: TypeScript, Express, PostgreSQL, Jest
      Architecture: Layered MVC — routes → controllers → services → repositories

      Here are the user stories for the backlog:
      - As a user, I want to register so I can access my todos
      - As a user, I want to login so I receive a JWT token
      - As a user, I want to create/read/update/delete my todos

      Shall I set up the project structure and generate the initial files?

You:  Yes, go ahead

AI:   [Generates and writes 12 files to your workspace:]
      src/app.ts
      src/routes/authRoutes.ts
      src/routes/todoRoutes.ts
      src/controllers/AuthController.ts
      src/controllers/TodoController.ts
      src/services/AuthService.ts
      src/services/TodoService.ts
      src/repositories/UserRepository.ts
      src/repositories/TodoRepository.ts
      src/models/User.ts
      src/models/Todo.ts
      src/config/database.ts

      [Knowledge graph now has 12 nodes, 18 import edges, 6 call edges]
      [All files are open in your editor]

You:  Now implement the AuthService.login() method with bcrypt and JWT

AI:   [Knowledge graph already knows AuthService imports UserRepository,
       that login() takes email+password, that UserRepository has findByEmail()]
      [Generates complete implementation with full context, no hallucinated imports]
```

---

## Troubleshooting

**"Ollama is not running"**
```bash
# Start Ollama manually
ollama serve

# Check it's listening
curl http://localhost:11434/api/tags
```

**No models in dropdown**
```bash
# Pull at least one model
ollama pull mistral
# Then click the ↻ refresh button next to the model dropdown
```

**Build fails with TypeScript errors**
```bash
# Make sure you have Node 18+
node --version

# Clean and rebuild
rm -rf node_modules dist out
npm install
npm run build
```

**Extension doesn't activate**
- Ensure you opened a folder (not just a file) in VS Code
- Check the "Output" panel → select "AI Coding Assistant" in the dropdown for logs

**Knowledge graph not updating**
```bash
# Manually trigger rebuild via Command Palette:
# Ctrl+Shift+P → "AI Assistant: Rebuild Knowledge Graph"
```

**VSIX packaging fails**
```bash
npm install -g @vscode/vsce
# If vsce complains about missing publisher in package.json,
# either set up a publisher account or use --no-rewrite flag:
vsce package --no-rewrite
```

---

## Project Files Created in Your Workspace

The extension creates a `.ai-assistant/` folder in your project root:

```
your-project/
└── .ai-assistant/
    ├── knowledge-graph.json    ← Code graph (auto-maintained)
    └── project-state.json      ← Requirements, SDLC state, architecture
```

Add to `.gitignore` if you don't want to commit them, or commit them to share
context with your team (recommended — they let anyone resume exactly where you left off).

---

## License

MIT — free to use, modify, and distribute.
```

---

*Built with VS Code Extension API · Ollama · TypeScript · Webpack*
