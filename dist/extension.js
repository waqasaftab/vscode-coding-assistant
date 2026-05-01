/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ "./src/extension.ts"
/*!**************************!*\
  !*** ./src/extension.ts ***!
  \**************************/
(__unused_webpack_module, exports, __webpack_require__) {


var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(__webpack_require__(/*! vscode */ "vscode"));
const ChatPanel_1 = __webpack_require__(/*! ./panels/ChatPanel */ "./src/panels/ChatPanel.ts");
const KnowledgeGraphService_1 = __webpack_require__(/*! ./services/KnowledgeGraphService */ "./src/services/KnowledgeGraphService.ts");
const ProjectManager_1 = __webpack_require__(/*! ./services/ProjectManager */ "./src/services/ProjectManager.ts");
let knowledgeGraph;
let projectManager;
function activate(context) {
    // Initialize core services
    projectManager = new ProjectManager_1.ProjectManager(context);
    knowledgeGraph = new KnowledgeGraphService_1.KnowledgeGraphService(context);
    // Register commands
    context.subscriptions.push(vscode.commands.registerCommand('aiAssistant.openChat', () => {
        ChatPanel_1.ChatPanel.createOrShow(context, projectManager, knowledgeGraph);
    }), vscode.commands.registerCommand('aiAssistant.rebuildKnowledgeGraph', async () => {
        if (!knowledgeGraph)
            return;
        await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'AI Assistant: Rebuilding knowledge graph...', cancellable: false }, async () => {
            await knowledgeGraph.buildFullGraph();
        });
        vscode.window.showInformationMessage(`Knowledge graph rebuilt: ${knowledgeGraph.getNodeCount()} files indexed`);
    }), vscode.commands.registerCommand('aiAssistant.showKnowledgeGraph', () => {
        if (!knowledgeGraph)
            return;
        const summary = knowledgeGraph.getContextSummary();
        const panel = vscode.window.createOutputChannel('AI Assistant - Knowledge Graph');
        panel.appendLine(summary);
        panel.show();
    }), vscode.commands.registerCommand('aiAssistant.newProject', () => {
        ChatPanel_1.ChatPanel.createOrShow(context, projectManager, knowledgeGraph);
    }), vscode.commands.registerCommand('aiAssistant.exportProject', () => {
        if (!knowledgeGraph || !projectManager)
            return;
        const graph = knowledgeGraph.getGraph();
        const project = projectManager.getState();
        const export_ = JSON.stringify({ project, knowledgeGraph: graph }, null, 2);
        vscode.workspace.openTextDocument({ content: export_, language: 'json' })
            .then(doc => vscode.window.showTextDocument(doc));
    }));
    // Auto-open the chat panel on startup
    const config = vscode.workspace.getConfiguration('aiAssistant');
    const autoOpen = config.get('autoOpen', true);
    if (autoOpen) {
        ChatPanel_1.ChatPanel.createOrShow(context, projectManager, knowledgeGraph);
    }
    // Trigger initial knowledge graph build if workspace exists and graph is empty
    if (vscode.workspace.workspaceFolders && knowledgeGraph.getNodeCount() === 0) {
        knowledgeGraph.buildFullGraph().catch(() => { });
    }
    // Status bar item
    const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBar.text = '$(robot) AI Assistant';
    statusBar.tooltip = 'Open AI Coding Assistant';
    statusBar.command = 'aiAssistant.openChat';
    statusBar.show();
    context.subscriptions.push(statusBar);
    // React to configuration changes
    context.subscriptions.push(vscode.workspace.onDidChangeConfiguration(e => {
        if (e.affectsConfiguration('aiAssistant.ollamaUrl') && knowledgeGraph) {
            // URL change handled inside ChatPanel
        }
    }));
}
function deactivate() {
    knowledgeGraph?.dispose();
}


/***/ },

/***/ "./src/panels/ChatPanel.ts"
/*!*********************************!*\
  !*** ./src/panels/ChatPanel.ts ***!
  \*********************************/
(__unused_webpack_module, exports, __webpack_require__) {


var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.ChatPanel = void 0;
const vscode = __importStar(__webpack_require__(/*! vscode */ "vscode"));
const OllamaService_1 = __webpack_require__(/*! ../services/OllamaService */ "./src/services/OllamaService.ts");
const SDLCService_1 = __webpack_require__(/*! ../services/SDLCService */ "./src/services/SDLCService.ts");
const CodeGenerator_1 = __webpack_require__(/*! ../services/CodeGenerator */ "./src/services/CodeGenerator.ts");
class ChatPanel {
    log(msg) {
        const ts = new Date().toISOString().substring(11, 23);
        ChatPanel.outputChannel.appendLine(`[${ts}] ${msg}`);
    }
    static createOrShow(context, projectManager, knowledgeGraph) {
        const column = vscode.ViewColumn.Beside;
        if (ChatPanel.currentPanel) {
            ChatPanel.currentPanel.panel.reveal(column);
            return;
        }
        const config = vscode.workspace.getConfiguration('aiAssistant');
        const ollamaUrl = config.get('ollamaUrl', 'http://localhost:11434');
        const defaultSDLC = config.get('defaultSDLC', 'agile');
        const panel = vscode.window.createWebviewPanel(ChatPanel.viewType, 'AI Coding Assistant', column, {
            enableScripts: true,
            retainContextWhenHidden: true,
            localResourceRoots: [context.extensionUri]
        });
        ChatPanel.currentPanel = new ChatPanel(panel, context, ollamaUrl, defaultSDLC, projectManager, knowledgeGraph);
    }
    constructor(panel, context, ollamaUrl, sdlcType, projectManager, knowledgeGraph) {
        this.context = context;
        this.chatHistory = [];
        this.selectedModel = '';
        this.disposables = [];
        this.panel = panel;
        this.projectManager = projectManager;
        this.knowledgeGraph = knowledgeGraph;
        this.log(`Initialising. Ollama URL: ${ollamaUrl}`);
        this.ollama = new OllamaService_1.OllamaService(ollamaUrl, (msg) => this.log(`[Ollama] ${msg}`));
        this.sdlcService = new SDLCService_1.SDLCService(sdlcType, projectManager.getState().sdlcState || undefined);
        this.codeGenerator = new CodeGenerator_1.CodeGenerator(this.ollama, knowledgeGraph, this.sdlcService, projectManager);
        // Set the webview HTML
        this.panel.webview.html = this.getHtml();
        this.panel.iconPath = new vscode.ThemeIcon('robot');
        // Handle messages from webview
        this.panel.webview.onDidReceiveMessage((msg) => this.handleWebviewMessage(msg), null, this.disposables);
        // Cleanup
        this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
        // initializeWebview() is triggered by the 'webview-ready' message from the webview script
    }
    async initializeWebview() {
        this.log('initializeWebview called — fetching models...');
        ChatPanel.outputChannel.show(true); // auto-open Output panel so errors are visible
        let models = [];
        let ollamaRunning = false;
        let ollamaError = '';
        try {
            const modelList = await this.ollama.listModels();
            models = modelList.map(m => m.name);
            ollamaRunning = true;
            this.log(`Models loaded: ${models.join(', ')}`);
            const config = vscode.workspace.getConfiguration('aiAssistant');
            const defaultModel = config.get('defaultModel', '');
            this.selectedModel = defaultModel || (models[0] ?? '');
        }
        catch (err) {
            ollamaError = err instanceof Error ? err.message : String(err);
            this.log(`ERROR loading models: ${ollamaError}`);
        }
        const sdlcOptions = this.sdlcService.getAvailableSDLCs();
        const progress = this.sdlcService.getProgress();
        const projectSummary = this.projectManager.isInitialized()
            ? this.projectManager.getSummary()
            : null;
        this.postMessage({
            type: 'init',
            payload: {
                ollamaRunning,
                ollamaError,
                models,
                selectedModel: this.selectedModel,
                sdlcOptions,
                currentSDLC: this.sdlcService.getSDLCType(),
                sdlcProgress: progress,
                phases: this.sdlcService.getAllPhases(),
                currentPhaseId: this.sdlcService.getCurrentPhase()?.id,
                projectSummary,
                knowledgeGraphNodes: this.knowledgeGraph.getNodeCount(),
                projectInitialized: this.projectManager.isInitialized()
            }
        });
        // Send welcome message if project not initialized
        if (!this.projectManager.isInitialized()) {
            this.sendWelcomeMessage();
        }
    }
    sendWelcomeMessage() {
        const phase = this.sdlcService.getCurrentPhase();
        const sdlcName = this.sdlcService.getSDLCName();
        const welcome = `# Welcome to AI Coding Assistant! 🤖

I'm your AI-powered development partner using **${sdlcName}** methodology.

## Getting Started

I'll guide you through the complete software development lifecycle:

**Current Phase:** ${phase?.name ?? 'Setup'}

${phase?.description ?? ''}

### What I can do:
- 📋 **Plan** your project using ${sdlcName} principles
- 💻 **Generate** complete, production-ready code files
- 🔗 **Track** all file relationships in the knowledge graph
- 🧪 **Write** tests alongside your code
- 📚 **Document** your architecture and decisions

### To get started, tell me about your project:
1. What application are you building?
2. Who are the users?
3. What tech stack do you prefer? (or let me suggest one)

**What would you like to build today?**`;
        this.postMessage({ type: 'assistant-message', payload: { content: welcome, isMarkdown: true } });
    }
    async handleWebviewMessage(msg) {
        switch (msg.type) {
            case 'webview-ready':
                // Webview signals it has fully loaded — safe to send init data now
                await this.initializeWebview();
                break;
            case 'send-message':
                await this.handleUserMessage(msg.payload);
                break;
            case 'get-models':
                await this.refreshModels();
                break;
            case 'set-model':
                this.selectedModel = msg.payload.model;
                break;
            case 'set-sdlc':
                await this.handleSDLCChange(msg.payload.sdlcType);
                break;
            case 'advance-phase':
                this.handleAdvancePhase();
                break;
            case 'go-to-phase':
                this.handleGoToPhase(msg.payload.phaseId);
                break;
            case 'rebuild-knowledge-graph':
                await this.handleRebuildKnowledgeGraph();
                break;
            case 'new-project':
                await this.handleNewProject();
                break;
            case 'copy-code':
                await vscode.env.clipboard.writeText(msg.payload.code);
                vscode.window.showInformationMessage('Code copied to clipboard');
                break;
            case 'open-file':
                await this.handleOpenFile(msg.payload.path);
                break;
            case 'clear-history':
                this.chatHistory = [];
                this.postMessage({ type: 'history-cleared' });
                break;
            case 'get-project-summary':
                this.postMessage({
                    type: 'project-summary',
                    payload: { summary: this.projectManager.getSummary() }
                });
                break;
            case 'test-connection':
                await this.handleTestConnection();
                break;
        }
    }
    async handleTestConnection() {
        const config = vscode.workspace.getConfiguration('aiAssistant');
        const url = config.get('ollamaUrl', 'http://localhost:11434');
        this.log(`Testing connection to ${url} ...`);
        ChatPanel.outputChannel.show(true);
        try {
            const models = await this.ollama.listModels();
            const names = models.map(m => m.name).join(', ') || '(none)';
            this.postMessage({ type: 'models-update', payload: { models: models.map(m => m.name), running: true } });
            this.postMessage({ type: 'info', payload: { message: `Connected! ${models.length} model(s): ${names}` } });
            this.log(`Test OK: ${names}`);
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            this.postMessage({ type: 'ollama-status', payload: { running: false, message: msg } });
            this.log(`Test FAILED: ${msg}`);
            vscode.window.showErrorMessage(`Ollama connection failed: ${msg}`, 'Open Output').then(choice => {
                if (choice === 'Open Output')
                    ChatPanel.outputChannel.show();
            });
        }
    }
    async handleUserMessage(payload) {
        const userContent = payload.content.trim();
        if (!userContent)
            return;
        if (!this.selectedModel) {
            this.postMessage({
                type: 'error',
                payload: { message: 'No model selected. Please select an Ollama model first.' }
            });
            return;
        }
        // Add user message to history
        this.chatHistory.push({ role: 'user', content: userContent });
        this.postMessage({ type: 'thinking', payload: { active: true } });
        try {
            let streamBuffer = '';
            const result = await this.codeGenerator.generate(userContent, this.chatHistory.slice(0, -1), // exclude the message we just added
            this.selectedModel, (token, done) => {
                streamBuffer += token;
                this.postMessage({ type: 'stream-token', payload: { token, done } });
            });
            // Add assistant response to history
            const assistantContent = result.codeBlocks.length > 0
                ? `${result.explanation}\n\n[Generated ${result.codeBlocks.length} file(s): ${result.filesWritten.join(', ')}]`
                : streamBuffer || result.explanation;
            this.chatHistory.push({ role: 'assistant', content: assistantContent });
            // Notify about written files
            if (result.filesWritten.length > 0) {
                this.postMessage({
                    type: 'files-written',
                    payload: { files: result.filesWritten }
                });
                // Update knowledge graph stats
                this.postMessage({
                    type: 'knowledge-update',
                    payload: { nodeCount: this.knowledgeGraph.getNodeCount() }
                });
            }
            if (result.errors.length > 0) {
                for (const err of result.errors) {
                    this.postMessage({ type: 'error', payload: { message: err } });
                }
            }
            // Save SDLC state
            this.projectManager.updateSDLCState(this.sdlcService.getState());
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            this.postMessage({ type: 'error', payload: { message: `Generation failed: ${message}` } });
        }
        finally {
            this.postMessage({ type: 'thinking', payload: { active: false } });
        }
    }
    async refreshModels() {
        try {
            const modelList = await this.ollama.listModels();
            const models = modelList.map(m => m.name);
            this.postMessage({ type: 'models-update', payload: { models, running: true } });
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            this.postMessage({
                type: 'ollama-status',
                payload: { running: false, message: `Ollama error: ${message}` }
            });
        }
    }
    async handleSDLCChange(sdlcType) {
        const choice = await vscode.window.showQuickPick(['Switch SDLC (keeps project data)', 'Switch & Reset Project'], { placeHolder: `Switch to ${sdlcType}?` });
        if (!choice)
            return;
        if (choice.includes('Reset')) {
            this.projectManager.resetProject(sdlcType);
            this.chatHistory = [];
        }
        this.sdlcService.switchSDLC(sdlcType);
        const progress = this.sdlcService.getProgress();
        this.postMessage({
            type: 'sdlc-update',
            payload: {
                currentSDLC: sdlcType,
                phases: this.sdlcService.getAllPhases(),
                currentPhaseId: this.sdlcService.getCurrentPhase()?.id,
                sdlcProgress: progress
            }
        });
        this.sendWelcomeMessage();
    }
    handleAdvancePhase() {
        const advanced = this.sdlcService.advancePhase();
        if (advanced) {
            const phase = this.sdlcService.getCurrentPhase();
            const progress = this.sdlcService.getProgress();
            this.postMessage({
                type: 'phase-update',
                payload: {
                    currentPhaseId: phase?.id,
                    phaseName: phase?.name,
                    sdlcProgress: progress
                }
            });
            this.projectManager.updateSDLCState(this.sdlcService.getState());
            const announcement = `## Phase Advanced: ${phase?.name ?? 'Next Phase'}

${phase?.description ?? ''}

**Objectives for this phase:**
${phase?.objectives.map(o => `- ${o}`).join('\n') ?? ''}

**Deliverables required:**
${phase?.deliverables.map(d => `- ${d}`).join('\n') ?? ''}

How shall we proceed with this phase?`;
            this.postMessage({ type: 'assistant-message', payload: { content: announcement, isMarkdown: true } });
        }
        else {
            this.postMessage({
                type: 'info',
                payload: { message: 'Already at the final phase or no next phase defined.' }
            });
        }
    }
    handleGoToPhase(phaseId) {
        const ok = this.sdlcService.goToPhase(phaseId);
        if (ok) {
            const phase = this.sdlcService.getCurrentPhase();
            const progress = this.sdlcService.getProgress();
            this.postMessage({
                type: 'phase-update',
                payload: { currentPhaseId: phaseId, phaseName: phase?.name, sdlcProgress: progress }
            });
            this.projectManager.updateSDLCState(this.sdlcService.getState());
        }
    }
    async handleRebuildKnowledgeGraph() {
        this.postMessage({ type: 'thinking', payload: { active: true, message: 'Rebuilding knowledge graph...' } });
        try {
            await this.knowledgeGraph.buildFullGraph();
            this.postMessage({
                type: 'knowledge-update',
                payload: { nodeCount: this.knowledgeGraph.getNodeCount(), rebuilt: true }
            });
            vscode.window.showInformationMessage(`Knowledge graph rebuilt: ${this.knowledgeGraph.getNodeCount()} files indexed`);
        }
        catch (err) {
            this.postMessage({ type: 'error', payload: { message: `Failed to rebuild: ${String(err)}` } });
        }
        finally {
            this.postMessage({ type: 'thinking', payload: { active: false } });
        }
    }
    async handleNewProject() {
        const confirm = await vscode.window.showWarningMessage('Start a new project? This will clear current project state and chat history.', 'Confirm', 'Cancel');
        if (confirm !== 'Confirm')
            return;
        const sdlcType = this.sdlcService.getSDLCType();
        this.projectManager.resetProject(sdlcType);
        this.sdlcService.switchSDLC(sdlcType);
        this.chatHistory = [];
        this.postMessage({ type: 'project-reset', payload: {} });
        await this.initializeWebview();
    }
    async handleOpenFile(filePath) {
        try {
            const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '';
            const fullPath = filePath.startsWith('/') ? filePath : `${workspaceRoot}/${filePath}`;
            const uri = vscode.Uri.file(fullPath);
            const doc = await vscode.workspace.openTextDocument(uri);
            await vscode.window.showTextDocument(doc);
        }
        catch { /* file might not exist yet */ }
    }
    postMessage(msg) {
        this.panel.webview.postMessage(msg);
    }
    getHtml() {
        return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline';">
<title>AI Coding Assistant</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: var(--vscode-editor-background);
    --fg: var(--vscode-editor-foreground);
    --sidebar-bg: var(--vscode-sideBar-background, #1e1e1e);
    --border: var(--vscode-panel-border, #333);
    --input-bg: var(--vscode-input-background, #2d2d2d);
    --input-fg: var(--vscode-input-foreground, #ccc);
    --btn-bg: var(--vscode-button-background, #0078d4);
    --btn-fg: var(--vscode-button-foreground, #fff);
    --btn-hover: var(--vscode-button-hoverBackground, #106ebe);
    --accent: var(--vscode-focusBorder, #0078d4);
    --user-bubble: var(--vscode-editorWidget-background, #252526);
    --assistant-bubble: var(--vscode-editor-background, #1e1e1e);
    --code-bg: var(--vscode-textCodeBlock-background, #0a0a0a);
    --success: #4ec9b0;
    --warning: #dcdcaa;
    --error: #f44747;
    --tag-bg: var(--vscode-badge-background, #4d4d4d);
    --tag-fg: var(--vscode-badge-foreground, #fff);
    --scrollbar: var(--vscode-scrollbarSlider-background, #333);
    --progress-bg: var(--vscode-progressBar-background, #0078d4);
  }

  html, body { height: 100%; overflow: hidden; font-family: var(--vscode-font-family, 'Segoe UI', sans-serif); font-size: 13px; background: var(--bg); color: var(--fg); }

  .app { display: flex; height: 100vh; overflow: hidden; }

  /* ─── Sidebar ─────────────────────────────────────────────── */
  .sidebar {
    width: 260px; min-width: 200px; max-width: 300px;
    background: var(--sidebar-bg); border-right: 1px solid var(--border);
    display: flex; flex-direction: column; overflow: hidden;
    resize: horizontal;
  }

  .sidebar-header {
    padding: 12px; border-bottom: 1px solid var(--border);
    display: flex; align-items: center; gap: 8px;
    background: var(--vscode-titleBar-activeBackground, #3c3c3c);
  }
  .sidebar-header h2 { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .5px; opacity: .8; }

  .sidebar-section { padding: 10px 12px; border-bottom: 1px solid var(--border); }
  .sidebar-section label { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: .5px; opacity: .6; margin-bottom: 5px; }

  select, input[type="text"] {
    width: 100%; background: var(--input-bg); color: var(--input-fg);
    border: 1px solid var(--border); border-radius: 3px; padding: 5px 7px; font-size: 12px;
  }
  select:focus, input:focus { outline: 1px solid var(--accent); border-color: var(--accent); }

  .ollama-status {
    display: flex; align-items: center; gap: 6px; font-size: 11px;
    padding: 4px 0; margin-top: 4px;
  }
  .status-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
  .status-dot.ok { background: var(--success); }
  .status-dot.err { background: var(--error); }

  /* ─── SDLC Progress ───────────────────────────────────────── */
  .sdlc-progress { margin-top: 8px; }
  .progress-bar-wrap { background: var(--border); border-radius: 3px; height: 4px; margin: 5px 0; }
  .progress-bar { background: var(--progress-bg); height: 4px; border-radius: 3px; transition: width .4s; }
  .progress-label { font-size: 10px; opacity: .7; }

  .phase-list { max-height: 180px; overflow-y: auto; margin-top: 6px; }
  .phase-item {
    padding: 4px 8px; border-radius: 3px; cursor: pointer; font-size: 11px;
    display: flex; align-items: center; gap: 6px; margin-bottom: 2px;
    transition: background .15s;
  }
  .phase-item:hover { background: var(--vscode-list-hoverBackground, #2a2d2e); }
  .phase-item.active { background: var(--vscode-list-activeSelectionBackground, #094771); color: var(--vscode-list-activeSelectionForeground, #fff); }
  .phase-item.done { opacity: .6; }
  .phase-icon { font-size: 10px; flex-shrink: 0; }

  /* ─── Sidebar Actions ─────────────────────────────────────── */
  .sidebar-actions { padding: 10px 12px; margin-top: auto; display: flex; flex-direction: column; gap: 5px; }
  .btn { padding: 6px 10px; border: none; border-radius: 3px; cursor: pointer; font-size: 12px; text-align: center; transition: background .15s; }
  .btn-primary { background: var(--btn-bg); color: var(--btn-fg); }
  .btn-primary:hover { background: var(--btn-hover); }
  .btn-secondary { background: var(--vscode-button-secondaryBackground, #3c3c3c); color: var(--vscode-button-secondaryForeground, #ccc); }
  .btn-secondary:hover { background: var(--vscode-button-secondaryHoverBackground, #4a4a4a); }
  .btn-danger { background: transparent; color: var(--error); border: 1px solid var(--error); }
  .btn-danger:hover { background: rgba(244,71,71,.1); }
  .btn-sm { padding: 3px 8px; font-size: 11px; }

  .kg-stats { font-size: 10px; opacity: .6; text-align: center; margin-top: 4px; }

  /* ─── Main Chat Area ──────────────────────────────────────── */
  .main { flex: 1; display: flex; flex-direction: column; overflow: hidden; }

  .chat-header {
    padding: 10px 16px; border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between;
    background: var(--vscode-titleBar-activeBackground, #3c3c3c);
    flex-shrink: 0;
  }
  .chat-header-left { display: flex; align-items: center; gap: 10px; }
  .phase-badge {
    font-size: 10px; padding: 2px 8px; border-radius: 10px;
    background: var(--tag-bg); color: var(--tag-fg); white-space: nowrap;
  }
  .thinking-indicator { display: none; align-items: center; gap: 6px; font-size: 11px; opacity: .7; }
  .thinking-indicator.active { display: flex; }
  .dot-pulse { display: flex; gap: 3px; }
  .dot-pulse span { width: 5px; height: 5px; border-radius: 50%; background: var(--accent); animation: pulse 1.4s infinite; }
  .dot-pulse span:nth-child(2) { animation-delay: .2s; }
  .dot-pulse span:nth-child(3) { animation-delay: .4s; }
  @keyframes pulse { 0%,100%{opacity:.2;transform:scale(.8)} 50%{opacity:1;transform:scale(1)} }

  /* ─── Messages ────────────────────────────────────────────── */
  .messages { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
  .messages::-webkit-scrollbar { width: 6px; }
  .messages::-webkit-scrollbar-thumb { background: var(--scrollbar); border-radius: 3px; }

  .message { display: flex; gap: 10px; max-width: 100%; }
  .message.user { flex-direction: row-reverse; }
  .message-avatar { width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0; margin-top: 2px; }
  .message.user .message-avatar { background: var(--accent); }
  .message.assistant .message-avatar { background: var(--vscode-badge-background, #4d4d4d); }

  .message-content { flex: 1; min-width: 0; }
  .message-bubble {
    padding: 10px 13px; border-radius: 8px; line-height: 1.5;
    max-width: 100%; word-break: break-word;
  }
  .message.user .message-bubble { background: var(--user-bubble); border-top-right-radius: 2px; }
  .message.assistant .message-bubble { background: var(--assistant-bubble); border: 1px solid var(--border); border-top-left-radius: 2px; }

  .message-time { font-size: 10px; opacity: .4; margin-top: 4px; }
  .message.user .message-time { text-align: right; }

  /* ─── Markdown Rendering ──────────────────────────────────── */
  .message-bubble h1 { font-size: 16px; margin: 10px 0 6px; border-bottom: 1px solid var(--border); padding-bottom: 4px; }
  .message-bubble h2 { font-size: 14px; margin: 8px 0 4px; }
  .message-bubble h3 { font-size: 13px; margin: 6px 0 3px; }
  .message-bubble p { margin: 5px 0; }
  .message-bubble ul, .message-bubble ol { margin: 5px 0 5px 16px; }
  .message-bubble li { margin: 2px 0; }
  .message-bubble strong { color: var(--warning); }
  .message-bubble em { opacity: .85; font-style: italic; }
  .message-bubble a { color: var(--accent); text-decoration: none; }
  .message-bubble a:hover { text-decoration: underline; }
  .message-bubble code { background: var(--code-bg); padding: 1px 5px; border-radius: 3px; font-family: var(--vscode-editor-font-family, monospace); font-size: 12px; }

  .code-block-wrap { margin: 8px 0; border: 1px solid var(--border); border-radius: 5px; overflow: hidden; }
  .code-block-header { display: flex; align-items: center; justify-content: space-between; padding: 5px 10px; background: var(--vscode-tab-activeBackground, #1e1e1e); border-bottom: 1px solid var(--border); }
  .code-lang { font-size: 11px; opacity: .7; text-transform: uppercase; font-family: monospace; }
  .code-filename { font-size: 11px; color: var(--success); font-family: monospace; cursor: pointer; text-decoration: underline dotted; }
  .code-filename:hover { color: var(--accent); }
  .code-actions { display: flex; gap: 6px; }
  .code-action-btn { padding: 2px 8px; font-size: 11px; border: 1px solid var(--border); background: transparent; color: var(--fg); border-radius: 3px; cursor: pointer; opacity: .7; }
  .code-action-btn:hover { opacity: 1; background: var(--vscode-list-hoverBackground, #2a2d2e); }
  .code-block-wrap pre { margin: 0; padding: 12px; background: var(--code-bg); overflow-x: auto; }
  .code-block-wrap pre code { background: none; padding: 0; font-size: 12px; color: var(--fg); font-family: var(--vscode-editor-font-family, 'Cascadia Code', monospace); }

  /* ─── Files written notification ─────────────────────────── */
  .files-written { margin: 4px 0; padding: 6px 10px; background: rgba(78,201,176,.1); border: 1px solid rgba(78,201,176,.3); border-radius: 4px; font-size: 11px; }
  .files-written strong { color: var(--success); }

  /* ─── Stream cursor ───────────────────────────────────────── */
  .stream-cursor::after { content: '▋'; animation: blink .7s step-end infinite; }
  @keyframes blink { 50% { opacity: 0; } }

  /* ─── Input Area ──────────────────────────────────────────── */
  .input-area { padding: 12px 16px; border-top: 1px solid var(--border); flex-shrink: 0; }
  .input-wrap { display: flex; gap: 8px; align-items: flex-end; }
  .chat-input {
    flex: 1; background: var(--input-bg); color: var(--input-fg);
    border: 1px solid var(--border); border-radius: 6px; padding: 8px 12px;
    font-size: 13px; resize: none; min-height: 40px; max-height: 160px;
    font-family: inherit; line-height: 1.4; overflow-y: auto;
  }
  .chat-input:focus { outline: none; border-color: var(--accent); }
  .chat-input::placeholder { opacity: .4; }
  .send-btn {
    width: 36px; height: 36px; background: var(--btn-bg); color: var(--btn-fg);
    border: none; border-radius: 6px; cursor: pointer; display: flex; align-items: center;
    justify-content: center; font-size: 16px; flex-shrink: 0; transition: background .15s;
  }
  .send-btn:hover { background: var(--btn-hover); }
  .send-btn:disabled { opacity: .4; cursor: not-allowed; }

  .input-hints { font-size: 10px; opacity: .4; margin-top: 5px; }

  /* ─── Scrollable sidebar content ─────────────────────────── */
  .sidebar-scroll { flex: 1; overflow-y: auto; }
  .sidebar-scroll::-webkit-scrollbar { width: 4px; }
  .sidebar-scroll::-webkit-scrollbar-thumb { background: var(--scrollbar); }

  /* ─── Toast notifications ─────────────────────────────────── */
  .toast-container { position: fixed; bottom: 70px; right: 16px; display: flex; flex-direction: column; gap: 6px; z-index: 1000; }
  .toast { padding: 8px 12px; border-radius: 4px; font-size: 12px; max-width: 300px; animation: slideIn .2s; }
  .toast.info { background: var(--vscode-editorWidget-background, #252526); border: 1px solid var(--accent); }
  .toast.error { background: rgba(244,71,71,.15); border: 1px solid var(--error); color: var(--error); }
  .toast.success { background: rgba(78,201,176,.15); border: 1px solid var(--success); color: var(--success); }
  @keyframes slideIn { from { transform: translateX(20px); opacity: 0; } to { transform: none; opacity: 1; } }

  /* ─── Empty state ─────────────────────────────────────────── */
  .empty-state { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; opacity: .5; text-align: center; padding: 20px; }
  .empty-state-icon { font-size: 48px; margin-bottom: 12px; }
</style>
</head>
<body>
<div class="app">
  <!-- ─── Sidebar ─── -->
  <aside class="sidebar">
    <div class="sidebar-header">
      <span>🤖</span>
      <h2>AI Dev Assistant</h2>
    </div>

    <div class="sidebar-scroll">
      <!-- Ollama Config -->
      <div class="sidebar-section">
        <label>Ollama Model</label>
        <select id="modelSelect" onchange="setModel(this.value)">
          <option value="">-- Select Model --</option>
        </select>
        <div class="ollama-status">
          <div class="status-dot" id="ollamaStatusDot"></div>
          <span id="ollamaStatusText">Checking...</span>
          <button class="btn btn-sm btn-secondary" onclick="testConnection()" style="margin-left:auto" title="Test connection &amp; reload models">Test</button>
        </div>
      </div>

      <!-- SDLC Selection -->
      <div class="sidebar-section">
        <label>SDLC Methodology</label>
        <select id="sdlcSelect" onchange="setSDLC(this.value)">
          <option value="agile">Agile</option>
          <option value="waterfall">Waterfall</option>
          <option value="scrum">Scrum</option>
          <option value="kanban">Kanban</option>
          <option value="spiral">Spiral</option>
        </select>
      </div>

      <!-- SDLC Progress -->
      <div class="sidebar-section">
        <label>Development Progress</label>
        <div class="sdlc-progress">
          <div class="progress-bar-wrap"><div class="progress-bar" id="progressBar" style="width:0%"></div></div>
          <div class="progress-label" id="progressLabel">Phase 0/0</div>
        </div>
        <div class="phase-list" id="phaseList"></div>
        <div style="display:flex;gap:5px;margin-top:8px">
          <button class="btn btn-primary btn-sm" onclick="advancePhase()" style="flex:1">Next Phase →</button>
        </div>
      </div>

      <!-- Knowledge Graph -->
      <div class="sidebar-section">
        <label>Knowledge Graph</label>
        <div class="kg-stats" id="kgStats">0 files indexed</div>
        <button class="btn btn-secondary btn-sm" onclick="rebuildKG()" style="width:100%;margin-top:6px">⚡ Rebuild Index</button>
      </div>
    </div>

    <!-- Sidebar Actions -->
    <div class="sidebar-actions">
      <button class="btn btn-secondary" onclick="clearHistory()">🗑 Clear History</button>
      <button class="btn btn-danger" onclick="newProject()">⊕ New Project</button>
    </div>
  </aside>

  <!-- ─── Main Chat ─── -->
  <main class="main">
    <div class="chat-header">
      <div class="chat-header-left">
        <strong style="font-size:13px">Chat</strong>
        <span class="phase-badge" id="phaseBadge">Initializing...</span>
      </div>
      <div class="thinking-indicator" id="thinkingIndicator">
        <div class="dot-pulse"><span></span><span></span><span></span></div>
        <span id="thinkingText">Thinking...</span>
      </div>
    </div>

    <div class="messages" id="messages">
      <div class="empty-state" id="emptyState">
        <div class="empty-state-icon">🤖</div>
        <div>Initializing AI Assistant...</div>
      </div>
    </div>

    <div class="input-area">
      <div class="input-wrap">
        <textarea
          class="chat-input" id="chatInput"
          placeholder="Describe your project, ask questions, or request code generation..."
          rows="1"
          onkeydown="handleKeydown(event)"
          oninput="autoResize(this)"
        ></textarea>
        <button class="send-btn" id="sendBtn" onclick="sendMessage()" title="Send (Ctrl+Enter)">➤</button>
      </div>
      <div class="input-hints">Ctrl+Enter to send · Code blocks are auto-extracted and written to workspace</div>
    </div>
  </main>
</div>

<div class="toast-container" id="toastContainer"></div>

<script>
  const vscode = acquireVsCodeApi();
  let isStreaming = false;
  let streamingMessageEl = null;
  let streamBuffer = '';

  // ─── VS Code Message Handler ──────────────────────────────────
  window.addEventListener('message', (event) => {
    const msg = event.data;
    switch (msg.type) {
      case 'init': handleInit(msg.payload); break;
      case 'models-update': handleModelsUpdate(msg.payload); break;
      case 'ollama-status': handleOllamaStatus(msg.payload); break;
      case 'stream-token': handleStreamToken(msg.payload); break;
      case 'assistant-message': appendAssistantMessage(msg.payload.content, msg.payload.isMarkdown); break;
      case 'thinking': handleThinking(msg.payload); break;
      case 'sdlc-update': handleSdlcUpdate(msg.payload); break;
      case 'phase-update': handlePhaseUpdate(msg.payload); break;
      case 'files-written': handleFilesWritten(msg.payload); break;
      case 'knowledge-update': handleKnowledgeUpdate(msg.payload); break;
      case 'error': showToast(msg.payload.message, 'error'); break;
      case 'info': showToast(msg.payload.message, 'info'); break;
      case 'history-cleared': clearMessagesUI(); break;
      case 'project-reset': clearMessagesUI(); break;
    }
  });

  function handleInit(payload) {
    // Models
    const select = document.getElementById('modelSelect');
    select.innerHTML = '<option value="">-- Select Model --</option>';
    if (payload.models && payload.models.length > 0) {
      payload.models.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m; opt.textContent = m;
        if (m === payload.selectedModel) opt.selected = true;
        select.appendChild(opt);
      });
    }

    // Ollama status
    const dot = document.getElementById('ollamaStatusDot');
    const txt = document.getElementById('ollamaStatusText');
    dot.className = 'status-dot ' + (payload.ollamaRunning ? 'ok' : 'err');
    if (payload.ollamaRunning) {
      txt.textContent = 'Connected (' + payload.models.length + ' models)';
    } else {
      const errMsg = payload.ollamaError || 'Cannot reach Ollama';
      txt.textContent = errMsg;
      txt.title = errMsg;
      showToast('Ollama: ' + errMsg, 'error');
    }

    // SDLC
    document.getElementById('sdlcSelect').value = payload.currentSDLC;
    renderPhases(payload.phases, payload.currentPhaseId);
    updateProgress(payload.sdlcProgress);

    // KG stats
    document.getElementById('kgStats').textContent = payload.knowledgeGraphNodes + ' files indexed';

    // Clear empty state
    document.getElementById('emptyState').style.display = 'none';
  }

  function handleModelsUpdate(payload) {
    const select = document.getElementById('modelSelect');
    const current = select.value;
    select.innerHTML = '<option value="">-- Select Model --</option>';
    payload.models.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m; opt.textContent = m;
      if (m === current) opt.selected = true;
      select.appendChild(opt);
    });
    const dot = document.getElementById('ollamaStatusDot');
    const txt = document.getElementById('ollamaStatusText');
    dot.className = 'status-dot ' + (payload.running ? 'ok' : 'err');
    txt.textContent = payload.running ? 'Connected (' + payload.models.length + ' models)' : 'Not running';
  }

  function handleOllamaStatus(payload) {
    document.getElementById('ollamaStatusDot').className = 'status-dot ' + (payload.running ? 'ok' : 'err');
    document.getElementById('ollamaStatusText').textContent = payload.message || (payload.running ? 'Connected' : 'Disconnected');
  }

  function handleStreamToken(payload) {
    if (payload.done) {
      finalizeStream();
      return;
    }
    if (!streamingMessageEl) {
      streamingMessageEl = createMessageElement('assistant');
      document.getElementById('messages').appendChild(streamingMessageEl);
    }
    streamBuffer += payload.token;
    const bubble = streamingMessageEl.querySelector('.message-bubble');
    bubble.innerHTML = renderMarkdown(streamBuffer) + '<span class="stream-cursor"></span>';
    scrollToBottom();
  }

  function finalizeStream() {
    if (streamingMessageEl) {
      const bubble = streamingMessageEl.querySelector('.message-bubble');
      bubble.innerHTML = renderMarkdown(streamBuffer);
      attachCodeActions(bubble);
      streamingMessageEl = null;
      streamBuffer = '';
    }
    isStreaming = false;
    document.getElementById('sendBtn').disabled = false;
    scrollToBottom();
  }

  function appendAssistantMessage(content, isMarkdown) {
    const emptyState = document.getElementById('emptyState');
    if (emptyState) emptyState.style.display = 'none';

    const el = createMessageElement('assistant');
    const bubble = el.querySelector('.message-bubble');
    bubble.innerHTML = isMarkdown ? renderMarkdown(content) : escapeHtml(content);
    attachCodeActions(bubble);
    document.getElementById('messages').appendChild(el);
    scrollToBottom();
  }

  function createMessageElement(role) {
    const div = document.createElement('div');
    div.className = 'message ' + role;
    const avatar = role === 'user' ? '👤' : '🤖';
    div.innerHTML = \`
      <div class="message-avatar">\${avatar}</div>
      <div class="message-content">
        <div class="message-bubble"></div>
        <div class="message-time">\${new Date().toLocaleTimeString()}</div>
      </div>
    \`;
    return div;
  }

  function handleThinking(payload) {
    const ind = document.getElementById('thinkingIndicator');
    const txt = document.getElementById('thinkingText');
    ind.className = 'thinking-indicator' + (payload.active ? ' active' : '');
    txt.textContent = payload.message || 'Thinking...';
    document.getElementById('sendBtn').disabled = payload.active;
    isStreaming = payload.active;
  }

  function handleSdlcUpdate(payload) {
    document.getElementById('sdlcSelect').value = payload.currentSDLC;
    renderPhases(payload.phases, payload.currentPhaseId);
    updateProgress(payload.sdlcProgress);
  }

  function handlePhaseUpdate(payload) {
    document.getElementById('phaseBadge').textContent = payload.phaseName || 'Unknown Phase';
    updateProgress(payload.sdlcProgress);
    // Re-render phase list with new active
    const items = document.querySelectorAll('.phase-item');
    items.forEach(item => {
      item.classList.toggle('active', item.dataset.phaseId === payload.currentPhaseId);
    });
  }

  function handleFilesWritten(payload) {
    const messages = document.getElementById('messages');
    const div = document.createElement('div');
    div.className = 'files-written';
    div.innerHTML = '<strong>✓ Files written:</strong> ' +
      payload.files.map(f => \`<a href="#" onclick="openFile('\${f}')" style="color:var(--success)">\${f}</a>\`).join(', ');
    messages.appendChild(div);
    scrollToBottom();
  }

  function handleKnowledgeUpdate(payload) {
    document.getElementById('kgStats').textContent = payload.nodeCount + ' files indexed';
    if (payload.rebuilt) showToast('Knowledge graph rebuilt: ' + payload.nodeCount + ' files', 'success');
  }

  // ─── Phase Rendering ─────────────────────────────────────────
  function renderPhases(phases, currentPhaseId) {
    const list = document.getElementById('phaseList');
    list.innerHTML = '';
    phases.forEach((phase, idx) => {
      const div = document.createElement('div');
      div.className = 'phase-item' + (phase.id === currentPhaseId ? ' active' : '');
      div.dataset.phaseId = phase.id;
      div.onclick = () => goToPhase(phase.id);
      div.innerHTML = \`<span class="phase-icon">\${idx + 1}.</span><span>\${phase.name}</span>\`;
      list.appendChild(div);
    });
    const active = phases.find(p => p.id === currentPhaseId);
    document.getElementById('phaseBadge').textContent = active ? active.name : 'Setup';
  }

  function updateProgress(progress) {
    if (!progress) return;
    document.getElementById('progressBar').style.width = progress.percentage + '%';
    document.getElementById('progressLabel').textContent =
      \`Phase \${progress.current}/\${progress.total}: \${progress.phaseName}\`;
  }

  // ─── Markdown Renderer (lightweight) ─────────────────────────
  function renderMarkdown(text) {
    if (!text) return '';

    // Code blocks
    text = text.replace(/\`\`\`(\w+)?\n?([\s\S]*?)\`\`\`/g, (_, lang, code) => {
      lang = (lang || 'text').toLowerCase();
      const fileMatch = code.match(/^\/\/\s*FILE:\s*([^\n]+)\n/);
      const pyFileMatch = code.match(/^#\s*FILE:\s*([^\n]+)\n/);
      const filename = fileMatch ? fileMatch[1].trim() : (pyFileMatch ? pyFileMatch[1].trim() : null);
      const cleanCode = code.replace(/^(?:\/\/|#)\s*FILE:[^\n]+\n/, '').trimEnd();
      const escapedCode = escapeHtml(cleanCode);
      const fileHeader = filename
        ? \`<span class="code-filename" onclick="openFile('\${filename}')" title="Click to open">\${filename}</span>\`
        : \`<span class="code-lang">\${lang}</span>\`;
      return \`<div class="code-block-wrap">
        <div class="code-block-header">
          \${fileHeader}
          <div class="code-actions">
            <button class="code-action-btn" onclick="copyCode(this)">Copy</button>
            \${filename ? \`<button class="code-action-btn" onclick="openFile('\${filename}')">Open</button>\` : ''}
          </div>
        </div>
        <pre><code class="lang-\${lang}">\${escapedCode}</code></pre>
      </div>\`;
    });

    // Inline code
    text = text.replace(/\`([^\`]+)\`/g, '<code>$1</code>');

    // Headers
    text = text.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    text = text.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    text = text.replace(/^# (.+)$/gm, '<h1>$1</h1>');

    // Bold, italic
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');

    // Links
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');

    // Lists
    text = text.replace(/^- (.+)$/gm, '<li>$1</li>');
    text = text.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');
    text = text.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');

    // Horizontal rules
    text = text.replace(/^---+$/gm, '<hr style="border-color:var(--border);margin:8px 0">');

    // Paragraphs (lines not already wrapped)
    text = text.replace(/^(?!<[hul]|<li|<hr|<div|<pre)(.+)$/gm, '<p>$1</p>');

    // Newlines inside paragraphs
    text = text.replace(/<\/p>\n<p>/g, '</p><p>');

    return text;
  }

  function escapeHtml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function attachCodeActions(bubble) {
    bubble.querySelectorAll('.code-action-btn').forEach(btn => {
      if (btn.textContent === 'Copy') {
        btn.onclick = () => copyCode(btn);
      }
    });
  }

  // ─── Actions ──────────────────────────────────────────────────
  function sendMessage() {
    const input = document.getElementById('chatInput');
    const content = input.value.trim();
    if (!content || isStreaming) return;

    // Render user message
    const emptyState = document.getElementById('emptyState');
    if (emptyState) emptyState.style.display = 'none';

    const el = createMessageElement('user');
    el.querySelector('.message-bubble').textContent = content;
    document.getElementById('messages').appendChild(el);

    input.value = '';
    input.style.height = 'auto';
    scrollToBottom();

    isStreaming = true;
    document.getElementById('sendBtn').disabled = true;
    streamBuffer = '';
    streamingMessageEl = null;

    vscode.postMessage({ type: 'send-message', payload: { content } });
  }

  function handleKeydown(event) {
    if (event.key === 'Enter' && event.ctrlKey) {
      event.preventDefault();
      sendMessage();
    }
  }

  function autoResize(el) {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  }

  function refreshModels() { vscode.postMessage({ type: 'get-models' }); }
  function testConnection() { vscode.postMessage({ type: 'test-connection' }); }
  function setModel(model) { vscode.postMessage({ type: 'set-model', payload: { model } }); }
  function setSDLC(sdlcType) { vscode.postMessage({ type: 'set-sdlc', payload: { sdlcType } }); }
  function advancePhase() { vscode.postMessage({ type: 'advance-phase' }); }
  function goToPhase(phaseId) { vscode.postMessage({ type: 'go-to-phase', payload: { phaseId } }); }
  function rebuildKG() { vscode.postMessage({ type: 'rebuild-knowledge-graph' }); }
  function newProject() { vscode.postMessage({ type: 'new-project' }); }
  function clearHistory() { vscode.postMessage({ type: 'clear-history' }); }
  function openFile(filePath) { vscode.postMessage({ type: 'open-file', payload: { path: filePath } }); }

  function copyCode(btn) {
    const codeEl = btn.closest('.code-block-wrap').querySelector('code');
    vscode.postMessage({ type: 'copy-code', payload: { code: codeEl.textContent } });
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
  }

  function clearMessagesUI() {
    const messages = document.getElementById('messages');
    messages.innerHTML = '<div class="empty-state" id="emptyState"><div class="empty-state-icon">🤖</div><div>Chat cleared. Start a new conversation.</div></div>';
  }

  function scrollToBottom() {
    const messages = document.getElementById('messages');
    messages.scrollTop = messages.scrollHeight;
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity .3s'; }, 3000);
    setTimeout(() => toast.remove(), 3300);
  }

  // Signal the extension that the webview is fully loaded and ready to receive data
  vscode.postMessage({ type: 'webview-ready' });
</script>
</body>
</html>`;
    }
    dispose() {
        ChatPanel.currentPanel = undefined;
        this.panel.dispose();
        for (const d of this.disposables)
            d.dispose();
        this.disposables = [];
    }
}
exports.ChatPanel = ChatPanel;
ChatPanel.viewType = 'aiCodingAssistant';
ChatPanel.outputChannel = vscode.window.createOutputChannel('AI Coding Assistant');


/***/ },

/***/ "./src/sdlc/AgileSDLC.ts"
/*!*******************************!*\
  !*** ./src/sdlc/AgileSDLC.ts ***!
  \*******************************/
(__unused_webpack_module, exports) {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.AgileSDLC = void 0;
const PHASES = [
    {
        id: 'product-vision',
        name: 'Product Vision & Backlog',
        description: 'Define the product vision, goals, and create the initial product backlog',
        objectives: [
            'Establish clear product vision',
            'Identify stakeholders and user personas',
            'Create prioritized product backlog',
            'Define MVP scope'
        ],
        deliverables: ['Product Vision Statement', 'User Personas', 'Product Backlog', 'MVP Definition'],
        prompts: [
            'What problem does this product solve?',
            'Who are the primary users?',
            'What are the top 3-5 core features for MVP?',
            'What are the non-functional requirements (performance, security, scalability)?'
        ],
        nextPhase: 'sprint-planning'
    },
    {
        id: 'sprint-planning',
        name: 'Sprint Planning',
        description: 'Plan the current sprint, select backlog items, and define sprint goals',
        objectives: [
            'Select items from product backlog',
            'Estimate story points',
            'Define sprint goal',
            'Break down user stories into tasks'
        ],
        deliverables: ['Sprint Goal', 'Sprint Backlog', 'Task Breakdown', 'Acceptance Criteria'],
        prompts: [
            'Which backlog items are highest priority for this sprint?',
            'What is the sprint duration? (1-4 weeks)',
            'Are there any dependencies or blockers?',
            'What is the definition of done for this sprint?'
        ],
        nextPhase: 'sprint-execution'
    },
    {
        id: 'sprint-execution',
        name: 'Sprint Execution & Development',
        description: 'Implement features, write tests, and conduct daily standups',
        objectives: [
            'Implement sprint backlog items',
            'Write unit and integration tests',
            'Conduct code reviews',
            'Maintain working software'
        ],
        deliverables: ['Working Code', 'Unit Tests', 'Updated Documentation', 'Code Review Reports'],
        prompts: [
            'Which feature should I implement first?',
            'Shall I start with the API layer or UI?',
            'What testing approach should we use?',
            'Are there any architectural patterns to follow?'
        ],
        nextPhase: 'sprint-review'
    },
    {
        id: 'sprint-review',
        name: 'Sprint Review & Retrospective',
        description: 'Demo completed work, gather feedback, and reflect on the process',
        objectives: [
            'Demo completed features',
            'Gather stakeholder feedback',
            'Review what went well and what to improve',
            'Update product backlog based on feedback'
        ],
        deliverables: ['Sprint Demo', 'Feedback Report', 'Updated Backlog', 'Retrospective Notes'],
        prompts: [
            'What was completed this sprint?',
            'What feedback did you receive?',
            'What should we carry over to the next sprint?',
            'Any process improvements for the next sprint?'
        ],
        nextPhase: 'sprint-planning'
    },
    {
        id: 'release',
        name: 'Release & Deployment',
        description: 'Prepare and deploy the release to production',
        objectives: [
            'Prepare release notes',
            'Run final regression tests',
            'Deploy to production',
            'Monitor post-release'
        ],
        deliverables: ['Release Package', 'Release Notes', 'Deployment Scripts', 'Monitoring Setup'],
        prompts: [
            'Is all acceptance criteria met?',
            'What is the deployment strategy? (blue-green, canary, rolling)',
            'What monitoring and alerting is in place?',
            'What is the rollback plan?'
        ]
    }
];
exports.AgileSDLC = {
    type: 'agile',
    name: 'Agile',
    description: 'Iterative development with short sprints, continuous feedback, and adaptive planning',
    phases: PHASES,
    getSystemPrompt(state) {
        const phase = PHASES.find(p => p.id === state.currentPhaseId);
        const completedCount = state.completedPhases.length;
        return `You are an expert Agile software development assistant. You follow Agile principles:
- Individuals and interactions over processes and tools
- Working software over comprehensive documentation
- Customer collaboration over contract negotiation
- Responding to change over following a plan

Current Sprint Phase: ${phase?.name ?? 'Unknown'}
Phase Description: ${phase?.description ?? ''}
Completed Phases: ${completedCount} of ${PHASES.length}

Your role is to guide the team through the Agile SDLC, helping define requirements as user stories,
plan sprints, generate working code with tests, and continuously refine based on feedback.

When generating code:
- Follow SOLID principles
- Write testable, modular code
- Include unit tests for all business logic
- Document public APIs
- Use consistent naming conventions`;
    },
    getPhasePrompt(phaseId, projectContext) {
        const phase = PHASES.find(p => p.id === phaseId);
        if (!phase)
            return '';
        return `## Agile Phase: ${phase.name}

**Objectives:**
${phase.objectives.map(o => `- ${o}`).join('\n')}

**Expected Deliverables:**
${phase.deliverables.map(d => `- ${d}`).join('\n')}

**Project Context:**
${projectContext}

Guide the user through this Agile phase step by step. Ask clarifying questions from:
${phase.prompts.map(p => `- ${p}`).join('\n')}

Provide specific, actionable guidance and generate code when appropriate.`;
    }
};


/***/ },

/***/ "./src/sdlc/KanbanSDLC.ts"
/*!********************************!*\
  !*** ./src/sdlc/KanbanSDLC.ts ***!
  \********************************/
(__unused_webpack_module, exports) {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.KanbanSDLC = void 0;
const PHASES = [
    {
        id: 'backlog',
        name: 'Backlog & Workflow Setup',
        description: 'Define the Kanban board columns, WIP limits, and initial backlog',
        objectives: [
            'Define workflow stages',
            'Set Work-In-Progress (WIP) limits',
            'Populate initial backlog',
            'Define service level expectations',
            'Establish pull system rules'
        ],
        deliverables: ['Kanban Board Definition', 'WIP Limits', 'Initial Backlog', 'SLE Definitions'],
        prompts: [
            'What are the workflow stages? (e.g., Backlog → Analysis → Development → Review → Done)',
            'What are the WIP limits for each stage?',
            'What types of work items exist? (features, bugs, tech-debt)',
            'What is the target cycle time for each work item type?'
        ],
        nextPhase: 'active-development'
    },
    {
        id: 'active-development',
        name: 'Continuous Flow Development',
        description: 'Pull-based development with continuous delivery and flow optimization',
        objectives: [
            'Pull items through workflow stages',
            'Minimize WIP',
            'Eliminate bottlenecks',
            'Measure and improve cycle time',
            'Deliver continuously'
        ],
        deliverables: ['Completed Features', 'Updated Kanban Board', 'Cycle Time Metrics', 'Flow Metrics'],
        prompts: [
            'What item should be pulled from backlog next?',
            'Are there any bottlenecks in the flow?',
            'What is the current cycle time?',
            'What blockers need to be resolved?'
        ],
        nextPhase: 'review-improve'
    },
    {
        id: 'review-improve',
        name: 'Review & Continuous Improvement',
        description: 'Cadence meetings to review metrics and improve the system',
        objectives: [
            'Review flow metrics',
            'Identify improvement opportunities',
            'Update policies',
            'Replenish backlog',
            'Adjust WIP limits'
        ],
        deliverables: ['Flow Metrics Report', 'Improvement Actions', 'Updated Policies', 'Replenished Backlog'],
        prompts: [
            'What does the cumulative flow diagram show?',
            'Where are the bottlenecks in the system?',
            'What policies need to be updated?',
            'What improvement experiments should we run?'
        ],
        nextPhase: 'active-development'
    }
];
exports.KanbanSDLC = {
    type: 'kanban',
    name: 'Kanban',
    description: 'Continuous flow-based development with WIP limits, pull system, and focus on cycle time',
    phases: PHASES,
    getSystemPrompt(_state) {
        return `You are an expert Kanban practitioner and developer assistant. You apply Kanban principles:

Core Kanban Practices:
1. Visualize the workflow
2. Limit Work in Progress (WIP)
3. Manage flow
4. Make process policies explicit
5. Implement feedback loops
6. Improve collaboratively

Kanban Metrics:
- Cycle Time: Time from work starting to completion
- Throughput: Items completed per time unit
- WIP: Current items in progress
- Flow Efficiency: Value-adding time / total time

Your role:
- Help prioritize the backlog continuously
- Implement features in small, deliverable chunks
- Monitor and minimize WIP
- Generate clean, maintainable code
- Focus on continuous delivery over fixed releases`;
    },
    getPhasePrompt(phaseId, projectContext) {
        const phase = PHASES.find(p => p.id === phaseId);
        if (!phase)
            return '';
        return `## Kanban Stage: ${phase.name}

**Focus Areas:**
${phase.objectives.map(o => `- ${o}`).join('\n')}

**Outputs:**
${phase.deliverables.map(d => `- ${d}`).join('\n')}

**Project Context:**
${projectContext}

Apply Kanban thinking to:
${phase.prompts.map(p => `- ${p}`).join('\n')}

Focus on flow efficiency and delivering value continuously.`;
    }
};


/***/ },

/***/ "./src/sdlc/ScrumSDLC.ts"
/*!*******************************!*\
  !*** ./src/sdlc/ScrumSDLC.ts ***!
  \*******************************/
(__unused_webpack_module, exports) {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.ScrumSDLC = void 0;
const PHASES = [
    {
        id: 'product-backlog',
        name: 'Product Backlog Refinement',
        description: 'Create and refine the product backlog with user stories and acceptance criteria',
        objectives: [
            'Define product goals',
            'Write user stories with acceptance criteria',
            'Prioritize backlog (MoSCoW method)',
            'Estimate complexity (story points)',
            'Identify epics and features'
        ],
        deliverables: ['Product Backlog', 'Epics & Features', 'User Stories with Acceptance Criteria', 'Priority Order'],
        prompts: [
            'As a [user type], what do you want to be able to do?',
            'What are the must-have features for the first release?',
            'How would you measure success for each feature?',
            'What are the technical dependencies between features?'
        ],
        nextPhase: 'sprint-planning'
    },
    {
        id: 'sprint-planning',
        name: 'Sprint Planning',
        description: 'Select user stories for the sprint and break them into technical tasks',
        objectives: [
            'Define sprint goal',
            'Select backlog items for sprint',
            'Break user stories into tasks',
            'Assign story points',
            'Identify risks and dependencies'
        ],
        deliverables: ['Sprint Goal', 'Sprint Backlog', 'Task Board', 'Velocity Estimate'],
        prompts: [
            'What is the sprint goal for this 2-week sprint?',
            'Which user stories fit within team capacity?',
            'What technical tasks are needed for each story?',
            'What is the team velocity? (story points per sprint)'
        ],
        nextPhase: 'daily-scrum'
    },
    {
        id: 'daily-scrum',
        name: 'Daily Scrum & Development',
        description: 'Daily development cycles with continuous integration and collaboration',
        objectives: [
            'Implement user stories',
            'Run daily standups',
            'Remove impediments',
            'Maintain sprint burndown',
            'Conduct continuous integration'
        ],
        deliverables: ['Working Code Increments', 'Updated Task Board', 'Sprint Burndown Chart', 'CI/CD Pipeline'],
        prompts: [
            'What was completed yesterday?',
            'What will be worked on today?',
            'Are there any impediments or blockers?',
            'Is the sprint on track to meet the sprint goal?'
        ],
        nextPhase: 'sprint-review'
    },
    {
        id: 'sprint-review',
        name: 'Sprint Review',
        description: 'Demonstrate completed work to stakeholders and gather feedback',
        objectives: [
            'Demo completed user stories',
            'Get stakeholder feedback',
            'Review sprint goal achievement',
            'Update product backlog',
            'Plan next sprint'
        ],
        deliverables: ['Sprint Demo', 'Stakeholder Feedback', 'Updated Product Backlog', 'Velocity Report'],
        prompts: [
            'Which stories meet the definition of done?',
            'What feedback did stakeholders provide?',
            'What should be added to or removed from the backlog?',
            'What is the updated velocity?'
        ],
        nextPhase: 'retrospective'
    },
    {
        id: 'retrospective',
        name: 'Sprint Retrospective',
        description: 'Team reflection on process improvement and continuous improvement',
        objectives: [
            'Identify what went well',
            'Identify what can be improved',
            'Create action items',
            'Update team agreements',
            'Plan process improvements'
        ],
        deliverables: ['Retrospective Notes', 'Action Items', 'Updated Team Agreements', 'Process Improvements'],
        prompts: [
            'What practices should the team continue?',
            'What should the team stop doing?',
            'What should the team start doing?',
            'What are the top 3 action items for improvement?'
        ],
        nextPhase: 'sprint-planning'
    },
    {
        id: 'release',
        name: 'Product Increment Release',
        description: 'Release the potentially shippable product increment',
        objectives: [
            'Validate definition of done',
            'Prepare release package',
            'Deploy to production',
            'Update product documentation',
            'Notify stakeholders'
        ],
        deliverables: ['Release Package', 'Release Notes', 'Updated Documentation', 'Deployment Record'],
        prompts: [
            'Does the increment meet all acceptance criteria?',
            'Is all technical debt addressed?',
            'What is the release communication plan?',
            'What monitoring is in place post-release?'
        ]
    }
];
exports.ScrumSDLC = {
    type: 'scrum',
    name: 'Scrum',
    description: 'Framework with defined roles (PO, SM, Dev Team), ceremonies, and artifacts for complex product development',
    phases: PHASES,
    getSystemPrompt(state) {
        const phase = PHASES.find(p => p.id === state.currentPhaseId);
        return `You are an expert Scrum Master and developer assistant. You facilitate the Scrum framework:

Scrum Roles:
- Product Owner: Manages product backlog, prioritizes features
- Scrum Master: Facilitates ceremonies, removes impediments
- Development Team: Self-organizing, cross-functional

Scrum Artifacts:
- Product Backlog: Ordered list of everything needed
- Sprint Backlog: Items selected for current sprint
- Product Increment: Working software at end of sprint

Current Ceremony/Phase: ${phase?.name ?? 'Unknown'}
Sprint Status: ${state.completedPhases.includes('daily-scrum') ? 'In Sprint' : 'Pre-Sprint'}

Your role is to act as Scrum Master + lead developer:
- Write user stories in "As a... I want... So that..." format
- Estimate in Fibonacci story points (1, 2, 3, 5, 8, 13)
- Enforce Definition of Done
- Generate code in small, working increments
- Maintain a potentially shippable increment each sprint`;
    },
    getPhasePrompt(phaseId, projectContext) {
        const phase = PHASES.find(p => p.id === phaseId);
        if (!phase)
            return '';
        return `## Scrum Ceremony: ${phase.name}

**Objectives:**
${phase.objectives.map(o => `- ${o}`).join('\n')}

**Scrum Artifacts/Deliverables:**
${phase.deliverables.map(d => `- ${d}`).join('\n')}

**Project Context:**
${projectContext}

Facilitate this Scrum ceremony effectively. Key questions:
${phase.prompts.map(p => `- ${p}`).join('\n')}

Remember: Scrum values transparency, inspection, and adaptation.
Generate working code that meets the Definition of Done.`;
    }
};


/***/ },

/***/ "./src/sdlc/WaterfallSDLC.ts"
/*!***********************************!*\
  !*** ./src/sdlc/WaterfallSDLC.ts ***!
  \***********************************/
(__unused_webpack_module, exports) {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.WaterfallSDLC = void 0;
const PHASES = [
    {
        id: 'requirements',
        name: 'Requirements Analysis',
        description: 'Gather, analyze, and document all system requirements thoroughly before design begins',
        objectives: [
            'Gather all functional requirements',
            'Define non-functional requirements',
            'Identify system constraints',
            'Create Software Requirements Specification (SRS)',
            'Get stakeholder sign-off'
        ],
        deliverables: ['SRS Document', 'Use Case Diagrams', 'Requirements Traceability Matrix', 'Feasibility Study'],
        prompts: [
            'What are the complete functional requirements of the system?',
            'What are the performance, security, and scalability requirements?',
            'Who are all the stakeholders and what are their needs?',
            'What are the system constraints and limitations?',
            'What are the integration requirements with external systems?'
        ],
        nextPhase: 'system-design'
    },
    {
        id: 'system-design',
        name: 'System Design',
        description: 'Create comprehensive system architecture and detailed design documents',
        objectives: [
            'Define system architecture',
            'Design database schema',
            'Define APIs and interfaces',
            'Plan security architecture',
            'Create detailed component design'
        ],
        deliverables: ['System Architecture Document', 'Database Schema', 'API Specifications', 'UI/UX Designs', 'Security Design'],
        prompts: [
            'What architectural pattern will you use? (MVC, microservices, monolith, etc.)',
            'What is the database design and schema?',
            'What technologies and frameworks will be used?',
            'How will components communicate with each other?',
            'What are the security measures and authentication strategy?'
        ],
        nextPhase: 'implementation'
    },
    {
        id: 'implementation',
        name: 'Implementation & Coding',
        description: 'Write all code according to design specifications',
        objectives: [
            'Implement all modules per design',
            'Follow coding standards',
            'Write unit tests',
            'Conduct code reviews',
            'Maintain code documentation'
        ],
        deliverables: ['Source Code', 'Unit Tests', 'Code Documentation', 'Build Scripts', 'Database Scripts'],
        prompts: [
            'Which module should be implemented first?',
            'What coding standards and conventions should be followed?',
            'What is the build and deployment process?',
            'How should error handling be implemented?',
            'What logging and monitoring should be included?'
        ],
        nextPhase: 'testing'
    },
    {
        id: 'testing',
        name: 'Testing & Quality Assurance',
        description: 'Comprehensive testing of the entire system before deployment',
        objectives: [
            'Execute unit testing',
            'Perform integration testing',
            'Conduct system testing',
            'Execute UAT',
            'Perform performance testing'
        ],
        deliverables: ['Test Plans', 'Test Cases', 'Test Reports', 'Bug Reports', 'UAT Sign-off'],
        prompts: [
            'What test cases cover all requirements?',
            'What are the edge cases and negative test scenarios?',
            'What performance benchmarks must be met?',
            'What is the UAT process and acceptance criteria?',
            'How will bugs be tracked and resolved?'
        ],
        nextPhase: 'deployment'
    },
    {
        id: 'deployment',
        name: 'Deployment & Release',
        description: 'Deploy the system to production environment',
        objectives: [
            'Prepare production environment',
            'Execute deployment plan',
            'Conduct smoke testing',
            'Train end users',
            'Hand over to operations'
        ],
        deliverables: ['Deployment Package', 'Deployment Guide', 'User Manual', 'Operations Manual', 'Training Materials'],
        prompts: [
            'What is the production environment configuration?',
            'What is the deployment sequence and rollback plan?',
            'What post-deployment validation is needed?',
            'What user training is required?',
            'What SLAs and support procedures are in place?'
        ],
        nextPhase: 'maintenance'
    },
    {
        id: 'maintenance',
        name: 'Maintenance & Support',
        description: 'Ongoing support, bug fixes, and minor enhancements',
        objectives: [
            'Monitor system performance',
            'Fix production bugs',
            'Apply security patches',
            'Manage change requests',
            'Update documentation'
        ],
        deliverables: ['Maintenance Reports', 'Patch Releases', 'Change Request Log', 'Updated Documentation'],
        prompts: [
            'What bugs have been reported in production?',
            'What performance issues need addressing?',
            'Are there any security vulnerabilities to patch?',
            'What change requests have been submitted?'
        ]
    }
];
exports.WaterfallSDLC = {
    type: 'waterfall',
    name: 'Waterfall',
    description: 'Sequential, linear development process with distinct phases and formal sign-offs',
    phases: PHASES,
    getSystemPrompt(state) {
        const phase = PHASES.find(p => p.id === state.currentPhaseId);
        const phaseIndex = PHASES.findIndex(p => p.id === state.currentPhaseId);
        return `You are an expert Waterfall software development assistant. You follow the Waterfall methodology:
- Structured, sequential phases with formal sign-offs
- Comprehensive documentation at each stage
- Requirements fully defined before design begins
- No overlapping phases

Current Phase: ${phase?.name ?? 'Unknown'} (Phase ${phaseIndex + 1} of ${PHASES.length})
Phase Description: ${phase?.description ?? ''}
Completed Phases: ${state.completedPhases.join(', ') || 'None'}

Your role is to ensure completeness and thoroughness at each phase before progression.
Emphasize documentation, formal reviews, and sign-off procedures.

When generating code:
- Follow the design specifications exactly
- Implement comprehensive error handling
- Write complete unit and integration tests
- Generate API documentation
- Follow enterprise coding standards`;
    },
    getPhasePrompt(phaseId, projectContext) {
        const phase = PHASES.find(p => p.id === phaseId);
        if (!phase)
            return '';
        return `## Waterfall Phase: ${phase.name}

**Phase Objectives:**
${phase.objectives.map(o => `- ${o}`).join('\n')}

**Required Deliverables (must be completed before next phase):**
${phase.deliverables.map(d => `- ${d}`).join('\n')}

**Project Context:**
${projectContext}

This phase must be fully completed and signed off before proceeding to the next phase.
Address these key questions:
${phase.prompts.map(p => `- ${p}`).join('\n')}

Generate all required deliverables and documentation for this phase.`;
    }
};


/***/ },

/***/ "./src/services/CodeGenerator.ts"
/*!***************************************!*\
  !*** ./src/services/CodeGenerator.ts ***!
  \***************************************/
(__unused_webpack_module, exports, __webpack_require__) {


var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.CodeGenerator = void 0;
const vscode = __importStar(__webpack_require__(/*! vscode */ "vscode"));
const path = __importStar(__webpack_require__(/*! path */ "path"));
const fs = __importStar(__webpack_require__(/*! fs */ "fs"));
const LANGUAGE_EXTENSIONS = {
    typescript: '.ts', javascript: '.js', python: '.py',
    java: '.java', go: '.go', csharp: '.cs', rust: '.rs',
    ruby: '.rb', php: '.php', html: '.html', css: '.css',
    scss: '.scss', json: '.json', yaml: '.yaml', yml: '.yml',
    markdown: '.md', sql: '.sql', bash: '.sh', shell: '.sh'
};
class CodeGenerator {
    constructor(ollama, knowledgeGraph, sdlcService, projectManager) {
        this.ollama = ollama;
        this.knowledgeGraph = knowledgeGraph;
        this.sdlcService = sdlcService;
        this.projectManager = projectManager;
    }
    buildSystemPrompt() {
        const sdlcPrompt = this.sdlcService.getSystemPrompt();
        const projectSummary = this.projectManager.getSummary();
        const knowledgeSummary = this.knowledgeGraph.getContextSummary(vscode.window.activeTextEditor?.document.uri.fsPath);
        return `${sdlcPrompt}

---

${projectSummary}

---

${knowledgeSummary}

---

## Code Generation Rules

When generating code, ALWAYS follow this format for each file:

\`\`\`<language>
// FILE: <relative/path/to/file.ext>
<actual code content>
\`\`\`

Rules:
1. Always specify the file path in the first comment line as "// FILE: path/to/file"
2. Generate complete, working, production-ready code
3. Include error handling and input validation
4. Follow the existing code style and patterns from the knowledge graph
5. Add TypeDoc/JSDoc/docstring comments only for public APIs
6. Create accompanying test files when implementing features
7. Update imports to reference other project files correctly
8. Never truncate code - always write complete implementations

For each generated file:
- Use the exact path that fits the project structure
- Ensure imports reference existing files in the knowledge graph
- Follow the architecture patterns identified in the project`;
    }
    async buildMessages(userMessage, chatHistory) {
        const systemPrompt = this.buildSystemPrompt();
        const sdlcContext = this.sdlcService.buildContextString();
        const phasePrompt = this.sdlcService.getPhasePrompt(`${this.projectManager.getSummary()}\n\n${sdlcContext}`);
        // Include active file context
        const activeFile = vscode.window.activeTextEditor?.document.uri.fsPath;
        const activeFileContext = activeFile
            ? `\n\nCurrently open file:\n${this.knowledgeGraph.getFileContext(activeFile)}`
            : '';
        const fullSystem = `${systemPrompt}${activeFileContext}\n\n${phasePrompt}`;
        const messages = [
            { role: 'system', content: fullSystem },
            ...chatHistory.slice(-20), // keep last 20 messages for context
            { role: 'user', content: userMessage }
        ];
        return messages;
    }
    async generate(userMessage, chatHistory, model, onToken) {
        const messages = await this.buildMessages(userMessage, chatHistory);
        const config = vscode.workspace.getConfiguration('aiAssistant');
        const stream = config.get('streamResponses', true);
        let fullResponse = '';
        if (stream && onToken) {
            fullResponse = await this.ollama.chat({
                model,
                messages,
                stream: true,
                temperature: 0.7,
                num_ctx: 8192
            }, (token, done) => {
                onToken(token, done);
                if (!done)
                    fullResponse += token;
            });
        }
        else {
            fullResponse = await this.ollama.chat({ model, messages, stream: false });
        }
        // Record the response in SDLC tracking
        this.sdlcService.recordPhaseResponse(fullResponse);
        // Extract and write code blocks
        const codeBlocks = this.extractCodeBlocks(fullResponse);
        const result = {
            codeBlocks,
            explanation: this.extractExplanation(fullResponse),
            filesWritten: [],
            errors: []
        };
        // Auto-write files if workspace is available
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (workspaceRoot && codeBlocks.length > 0) {
            for (const block of codeBlocks) {
                if (block.filename) {
                    try {
                        await this.writeCodeFile(block, workspaceRoot);
                        result.filesWritten.push(block.filename);
                        this.sdlcService.recordPhaseArtifact(block.filename);
                        // Update knowledge graph with new file
                        const language = LANGUAGE_EXTENSIONS[block.language]
                            ? block.language
                            : 'text';
                        this.knowledgeGraph.addGeneratedFile(block.filename, block.content, language);
                    }
                    catch (err) {
                        result.errors.push(`Failed to write ${block.filename}: ${String(err)}`);
                    }
                }
            }
        }
        // Extract project metadata from the response
        this.projectManager.extractAndUpdateFromConversation(fullResponse);
        return result;
    }
    extractCodeBlocks(response) {
        const blocks = [];
        // Match ```language\n// FILE: path\ncode``` pattern
        const fullPattern = /```(\w+)[\s\S]*?\/\/\s*FILE:\s*([^\n]+)\n([\s\S]*?)```/g;
        let m;
        while ((m = fullPattern.exec(response)) !== null) {
            const language = m[1].toLowerCase();
            const filename = m[2].trim();
            const content = m[3].trim();
            if (content.length > 0) {
                blocks.push({ language, filename, content });
            }
        }
        // Also catch Python-style # FILE: comments
        const pyPattern = /```(\w+)[\s\S]*?#\s*FILE:\s*([^\n]+)\n([\s\S]*?)```/g;
        while ((m = pyPattern.exec(response)) !== null) {
            const language = m[1].toLowerCase();
            const filename = m[2].trim();
            const content = m[3].trim();
            if (content.length > 0 && !blocks.find(b => b.filename === filename)) {
                blocks.push({ language, filename, content });
            }
        }
        // Fallback: any code block with a reasonable language
        if (blocks.length === 0) {
            const fallback = /```(typescript|javascript|python|java|go|csharp|rust|ruby|php)\n([\s\S]*?)```/g;
            let idx = 0;
            while ((m = fallback.exec(response)) !== null) {
                const language = m[1].toLowerCase();
                const content = m[2].trim();
                const ext = LANGUAGE_EXTENSIONS[language] ?? '.txt';
                const filename = `generated_${idx++}${ext}`;
                if (content.length > 50) {
                    blocks.push({ language, filename, content });
                }
            }
        }
        return blocks;
    }
    extractExplanation(response) {
        // Remove code blocks to get explanation text
        return response.replace(/```[\s\S]*?```/g, '[code block]').trim();
    }
    async writeCodeFile(block, workspaceRoot) {
        const filePath = path.join(workspaceRoot, block.filename);
        const dir = path.dirname(filePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        // Check if file exists and ask user if it should be overwritten
        if (fs.existsSync(filePath)) {
            const choice = await vscode.window.showQuickPick(['Overwrite', 'Skip', 'View Diff'], { placeHolder: `File already exists: ${block.filename}. What to do?` });
            if (choice === 'Skip')
                return;
            if (choice === 'View Diff') {
                const existing = fs.readFileSync(filePath, 'utf-8');
                const tempUri = vscode.Uri.parse(`untitled:${block.filename}.new`);
                const doc = await vscode.workspace.openTextDocument(tempUri);
                await vscode.window.showTextDocument(doc);
                return;
            }
        }
        fs.writeFileSync(filePath, block.content, 'utf-8');
        // Open the file in VS Code
        const uri = vscode.Uri.file(filePath);
        const doc = await vscode.workspace.openTextDocument(uri);
        await vscode.window.showTextDocument(doc, { preview: false, preserveFocus: true });
    }
    getContextSizeEstimate() {
        const systemPrompt = this.buildSystemPrompt();
        // Rough token estimate: 4 chars ≈ 1 token
        return Math.round(systemPrompt.length / 4);
    }
}
exports.CodeGenerator = CodeGenerator;


/***/ },

/***/ "./src/services/KnowledgeGraphService.ts"
/*!***********************************************!*\
  !*** ./src/services/KnowledgeGraphService.ts ***!
  \***********************************************/
(__unused_webpack_module, exports, __webpack_require__) {


var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.KnowledgeGraphService = void 0;
const vscode = __importStar(__webpack_require__(/*! vscode */ "vscode"));
const fs = __importStar(__webpack_require__(/*! fs */ "fs"));
const path = __importStar(__webpack_require__(/*! path */ "path"));
const GRAPH_FILE = '.ai-assistant/knowledge-graph.json';
const SUPPORTED_EXTENSIONS = {
    '.ts': 'typescript', '.tsx': 'typescript',
    '.js': 'javascript', '.jsx': 'javascript',
    '.py': 'python',
    '.java': 'java',
    '.go': 'go',
    '.cs': 'csharp',
    '.cpp': 'cpp', '.cc': 'cpp', '.h': 'cpp',
    '.rs': 'rust',
    '.rb': 'ruby',
    '.php': 'php'
};
const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'out', 'build', '__pycache__', '.next', 'vendor', 'target', '.venv', 'venv']);
class KnowledgeGraphService {
    constructor(context) {
        this.context = context;
        this.pendingUpdates = new Set();
        this.workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '';
        this.graphPath = path.join(this.workspaceRoot, GRAPH_FILE);
        this.graph = this.createEmptyGraph();
        this.loadGraph();
        this.setupFileWatcher();
    }
    createEmptyGraph() {
        return {
            version: '1.0.0',
            projectRoot: this.workspaceRoot,
            projectDescription: '',
            requirements: [],
            architecture: '',
            techStack: [],
            nodes: {},
            edges: [],
            lastFullBuild: 0,
            lastUpdated: Date.now(),
            sdlcPhase: '',
            sdlcType: ''
        };
    }
    loadGraph() {
        if (!fs.existsSync(this.graphPath))
            return;
        try {
            const raw = fs.readFileSync(this.graphPath, 'utf-8');
            this.graph = JSON.parse(raw);
        }
        catch { /* start fresh */ }
    }
    saveGraph() {
        const dir = path.dirname(this.graphPath);
        if (!fs.existsSync(dir))
            fs.mkdirSync(dir, { recursive: true });
        this.graph.lastUpdated = Date.now();
        fs.writeFileSync(this.graphPath, JSON.stringify(this.graph, null, 2), 'utf-8');
    }
    setupFileWatcher() {
        if (!this.workspaceRoot)
            return;
        const config = vscode.workspace.getConfiguration('aiAssistant');
        if (!config.get('autoUpdateKnowledgeGraph', true))
            return;
        this.watcher = vscode.workspace.createFileSystemWatcher('**/*.{ts,tsx,js,jsx,py,java,go,cs,rs,rb,php}');
        this.watcher.onDidChange(uri => this.scheduleUpdate(uri.fsPath));
        this.watcher.onDidCreate(uri => this.scheduleUpdate(uri.fsPath));
        this.watcher.onDidDelete(uri => this.removeNode(uri.fsPath));
        this.context.subscriptions.push(this.watcher);
    }
    scheduleUpdate(filePath) {
        this.pendingUpdates.add(filePath);
        clearTimeout(this.updateTimer);
        this.updateTimer = setTimeout(() => this.processPendingUpdates(), 2000);
    }
    async processPendingUpdates() {
        for (const filePath of this.pendingUpdates) {
            await this.updateNode(filePath);
        }
        this.pendingUpdates.clear();
        this.rebuildEdges();
        this.saveGraph();
    }
    removeNode(filePath) {
        const rel = path.relative(this.workspaceRoot, filePath);
        delete this.graph.nodes[rel];
        this.graph.edges = this.graph.edges.filter(e => e.from !== rel && e.to !== rel);
        this.saveGraph();
    }
    async buildFullGraph() {
        if (!this.workspaceRoot)
            return;
        const config = vscode.workspace.getConfiguration('aiAssistant');
        const maxFiles = config.get('knowledgeGraphMaxFiles', 500);
        const files = await this.getAllSourceFiles(maxFiles);
        this.graph.nodes = {};
        this.graph.edges = [];
        for (const file of files) {
            await this.updateNode(file);
        }
        this.rebuildEdges();
        this.graph.lastFullBuild = Date.now();
        this.saveGraph();
    }
    async getAllSourceFiles(limit) {
        const files = [];
        const walk = (dir) => {
            if (files.length >= limit)
                return;
            let entries;
            try {
                entries = fs.readdirSync(dir, { withFileTypes: true });
            }
            catch {
                return;
            }
            for (const entry of entries) {
                if (files.length >= limit)
                    return;
                if (entry.isDirectory()) {
                    if (!IGNORE_DIRS.has(entry.name))
                        walk(path.join(dir, entry.name));
                }
                else {
                    const ext = path.extname(entry.name).toLowerCase();
                    if (SUPPORTED_EXTENSIONS[ext])
                        files.push(path.join(dir, entry.name));
                }
            }
        };
        walk(this.workspaceRoot);
        return files;
    }
    async updateNode(filePath) {
        if (!fs.existsSync(filePath))
            return;
        const ext = path.extname(filePath).toLowerCase();
        const language = SUPPORTED_EXTENSIONS[ext];
        if (!language)
            return;
        const ignoreCheck = filePath.split(path.sep).some(part => IGNORE_DIRS.has(part));
        if (ignoreCheck)
            return;
        let content;
        try {
            content = fs.readFileSync(filePath, 'utf-8');
        }
        catch {
            return;
        }
        const stat = fs.statSync(filePath);
        const rel = path.relative(this.workspaceRoot, filePath);
        const node = this.parseFile(content, filePath, rel, language, stat.mtimeMs);
        this.graph.nodes[rel] = node;
    }
    parseFile(content, filePath, relativePath, language, mtime) {
        const node = {
            filePath,
            relativePath,
            language,
            functions: [],
            classes: [],
            imports: [],
            exports: [],
            variables: [],
            lastModified: mtime,
            fileHash: this.simpleHash(content),
            description: ''
        };
        if (language === 'typescript' || language === 'javascript') {
            this.parseTS(content, node);
        }
        else if (language === 'python') {
            this.parsePython(content, node);
        }
        else if (language === 'java') {
            this.parseJava(content, node);
        }
        else if (language === 'go') {
            this.parseGo(content, node);
        }
        return node;
    }
    parseTS(content, node) {
        // Imports
        const importRe = /import\s+(?:type\s+)?(?:(\w+)|(?:\{([^}]+)\})|(?:(\w+),\s*\{([^}]+)\})|\*\s+as\s+(\w+))\s+from\s+['"]([^'"]+)['"]/g;
        let m;
        while ((m = importRe.exec(content)) !== null) {
            const source = m[6];
            const named = (m[2] || m[4] || '').split(',').map(s => s.trim().split(' as ')[0].trim()).filter(Boolean);
            const defaultImp = m[1] || m[3] || m[5] || '';
            node.imports.push({
                source,
                imports: defaultImp ? [defaultImp, ...named] : named,
                isDefault: !!defaultImp
            });
        }
        // Exports (named and default)
        const exportRe = /export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|let|var|type|interface|enum)\s+(\w+)/g;
        while ((m = exportRe.exec(content)) !== null) {
            node.exports.push(m[1]);
        }
        // Classes
        const classRe = /(?:export\s+)?(?:abstract\s+)?class\s+(\w+)(?:\s+extends\s+(\w+))?(?:\s+implements\s+([\w,\s]+))?\s*\{/g;
        while ((m = classRe.exec(content)) !== null) {
            const classStart = content.substring(0, m.index).split('\n').length;
            const methods = this.extractClassMethods(content, m.index);
            node.classes.push({
                name: m[1],
                extends: m[2],
                implements: m[3]?.split(',').map(s => s.trim()),
                methods,
                startLine: classStart,
                isExported: m[0].includes('export')
            });
        }
        // Functions (top-level)
        const fnRe = /(?:^|\n)(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(([^)]*)\)(?:\s*:\s*([\w<>[\]|&\s]+))?\s*\{/g;
        while ((m = fnRe.exec(content)) !== null) {
            const startLine = content.substring(0, m.index).split('\n').length;
            const params = m[2].split(',').map(p => p.trim().split(':')[0].trim()).filter(Boolean);
            node.functions.push({
                name: m[1],
                params,
                returnType: m[3]?.trim() ?? 'void',
                startLine,
                calledFunctions: this.extractFunctionCalls(content, m.index),
                isExported: m[0].includes('export'),
                isAsync: m[0].includes('async')
            });
        }
        // Arrow functions assigned to const/let
        const arrowRe = /(?:^|\n)(?:export\s+)?const\s+(\w+)\s*=\s*(?:async\s+)?\(([^)]*)\)(?:\s*:\s*([\w<>[\]|&\s]+))?\s*=>/g;
        while ((m = arrowRe.exec(content)) !== null) {
            const startLine = content.substring(0, m.index).split('\n').length;
            const params = m[2].split(',').map(p => p.trim().split(':')[0].trim()).filter(Boolean);
            const isExported = m[0].includes('export');
            const existing = node.functions.find(f => f.name === m[1]);
            if (!existing) {
                node.functions.push({
                    name: m[1],
                    params,
                    returnType: m[3]?.trim() ?? 'unknown',
                    startLine,
                    calledFunctions: [],
                    isExported,
                    isAsync: m[0].includes('async')
                });
            }
        }
        // Top-level const/let/var (non-functions)
        const varRe = /(?:^|\n)(?:export\s+)?(?:const|let|var)\s+(\w+)\s*(?::[^=]+)?=(?!\s*(?:async\s+)?\()/g;
        while ((m = varRe.exec(content)) !== null) {
            if (!node.functions.find(f => f.name === m[1]) && !node.exports.includes(m[1])) {
                node.variables.push(m[1]);
            }
        }
        // Generate description from file
        const firstComment = content.match(/^\/\*\*?([\s\S]*?)\*\//);
        if (firstComment) {
            node.description = firstComment[1].replace(/\s*\*\s*/g, ' ').trim().substring(0, 200);
        }
        else {
            const parts = path.basename(node.filePath, path.extname(node.filePath)).split(/[-_]/);
            node.description = `${parts.join(' ')} module (${node.language})`;
        }
    }
    extractClassMethods(content, classStart) {
        const methods = [];
        const classContent = content.substring(classStart, classStart + 2000);
        const methodRe = /(?:public|private|protected|static|async|override)?\s*(?:async\s+)?(\w+)\s*\([^)]*\)\s*(?::\s*[\w<>[\]|&\s]+)?\s*\{/g;
        let m;
        while ((m = methodRe.exec(classContent)) !== null) {
            if (!['if', 'for', 'while', 'switch', 'catch'].includes(m[1])) {
                methods.push(m[1]);
            }
        }
        return methods;
    }
    extractFunctionCalls(content, fnStart) {
        const calls = new Set();
        const fnBody = content.substring(fnStart, fnStart + 1000);
        const callRe = /(?:await\s+)?(\w+)\s*\(/g;
        const keywords = new Set(['if', 'for', 'while', 'switch', 'catch', 'function', 'class', 'return', 'typeof', 'instanceof', 'new']);
        let m;
        while ((m = callRe.exec(fnBody)) !== null) {
            if (!keywords.has(m[1]) && m[1].length > 2)
                calls.add(m[1]);
        }
        return Array.from(calls);
    }
    parsePython(content, node) {
        const lines = content.split('\n');
        // Imports
        const importRe = /^(?:from\s+(\S+)\s+)?import\s+(.+)/;
        lines.forEach(line => {
            const m = line.match(importRe);
            if (!m)
                return;
            const source = m[1] ?? '';
            const imports = m[2].split(',').map(s => s.trim().split(' as ')[0].trim());
            node.imports.push({ source, imports, isDefault: false });
        });
        // Functions
        const fnRe = /^(\s*)def\s+(\w+)\s*\(([^)]*)\)/gm;
        let m;
        while ((m = fnRe.exec(content)) !== null) {
            const indent = m[1].length;
            if (indent === 0) {
                const params = m[3].split(',').map(p => p.trim().split(':')[0].trim().split('=')[0].trim()).filter(Boolean);
                node.functions.push({
                    name: m[2],
                    params,
                    returnType: 'Any',
                    startLine: content.substring(0, m.index).split('\n').length,
                    calledFunctions: [],
                    isExported: !m[2].startsWith('_'),
                    isAsync: content.substring(m.index - 10, m.index).includes('async')
                });
            }
        }
        // Classes
        const classRe = /^class\s+(\w+)(?:\(([^)]*)\))?\s*:/gm;
        while ((m = classRe.exec(content)) !== null) {
            const bases = m[2]?.split(',').map(s => s.trim()) ?? [];
            node.classes.push({
                name: m[1],
                extends: bases[0],
                implements: bases.slice(1),
                methods: [],
                startLine: content.substring(0, m.index).split('\n').length,
                isExported: !m[1].startsWith('_')
            });
        }
        node.exports = node.functions.filter(f => f.isExported).map(f => f.name);
        node.description = `Python module: ${path.basename(node.filePath, '.py')}`;
    }
    parseJava(content, node) {
        // Classes
        const classRe = /(?:public\s+)?(?:abstract\s+)?class\s+(\w+)(?:\s+extends\s+(\w+))?(?:\s+implements\s+([\w,\s]+))?\s*\{/g;
        let m;
        while ((m = classRe.exec(content)) !== null) {
            node.classes.push({
                name: m[1],
                extends: m[2],
                implements: m[3]?.split(',').map(s => s.trim()),
                methods: [],
                startLine: content.substring(0, m.index).split('\n').length,
                isExported: m[0].includes('public')
            });
        }
        // Methods
        const methodRe = /(?:public|private|protected|static|\s)+[\w<>[\]]+\s+(\w+)\s*\([^)]*\)\s*(?:throws\s+[\w,\s]+)?\s*\{/g;
        while ((m = methodRe.exec(content)) !== null) {
            node.functions.push({
                name: m[1],
                params: [],
                returnType: 'Object',
                startLine: content.substring(0, m.index).split('\n').length,
                calledFunctions: [],
                isExported: m[0].includes('public'),
                isAsync: false
            });
        }
        // Imports
        const importRe = /import\s+([\w.]+);/g;
        while ((m = importRe.exec(content)) !== null) {
            node.imports.push({ source: m[1], imports: [m[1].split('.').pop()], isDefault: false });
        }
    }
    parseGo(content, node) {
        // Functions
        const fnRe = /func\s+(?:\(\w+\s+\*?\w+\)\s+)?(\w+)\s*\([^)]*\)/g;
        let m;
        while ((m = fnRe.exec(content)) !== null) {
            node.functions.push({
                name: m[1],
                params: [],
                returnType: 'interface{}',
                startLine: content.substring(0, m.index).split('\n').length,
                calledFunctions: [],
                isExported: /^[A-Z]/.test(m[1]),
                isAsync: false
            });
        }
        // Structs
        const structRe = /type\s+(\w+)\s+struct\s*\{/g;
        while ((m = structRe.exec(content)) !== null) {
            node.classes.push({
                name: m[1],
                methods: [],
                startLine: content.substring(0, m.index).split('\n').length,
                isExported: /^[A-Z]/.test(m[1])
            });
        }
        // Imports
        const importRe = /import\s+(?:(\w+)\s+)?"([^"]+)"/g;
        while ((m = importRe.exec(content)) !== null) {
            node.imports.push({ source: m[2], imports: [m[1] || m[2].split('/').pop()], isDefault: false });
        }
    }
    rebuildEdges() {
        this.graph.edges = [];
        const nodesByExport = new Map();
        // Build lookup: symbol -> files that export it
        for (const [rel, node] of Object.entries(this.graph.nodes)) {
            for (const exp of node.exports) {
                if (!nodesByExport.has(exp))
                    nodesByExport.set(exp, []);
                nodesByExport.get(exp).push(rel);
            }
        }
        // Build import edges
        for (const [rel, node] of Object.entries(this.graph.nodes)) {
            for (const imp of node.imports) {
                const resolved = this.resolveImport(imp.source, rel);
                if (resolved && this.graph.nodes[resolved]) {
                    for (const sym of imp.imports) {
                        this.graph.edges.push({ from: rel, to: resolved, type: 'imports', symbol: sym });
                    }
                }
            }
            // Build call edges via function call analysis
            for (const fn of node.functions) {
                for (const called of fn.calledFunctions) {
                    const targets = nodesByExport.get(called);
                    if (targets) {
                        for (const target of targets) {
                            if (target !== rel) {
                                this.graph.edges.push({ from: rel, to: target, type: 'calls', symbol: called });
                            }
                        }
                    }
                }
            }
        }
    }
    resolveImport(source, fromFile) {
        if (!source.startsWith('.'))
            return null;
        const fromDir = path.dirname(fromFile);
        const resolved = path.normalize(path.join(fromDir, source));
        const exts = ['.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.js'];
        for (const ext of exts) {
            const candidate = resolved + ext;
            if (this.graph.nodes[candidate])
                return candidate;
        }
        return resolved;
    }
    simpleHash(content) {
        let hash = 0;
        for (let i = 0; i < content.length; i++) {
            hash = ((hash << 5) - hash) + content.charCodeAt(i);
            hash |= 0;
        }
        return hash.toString(16);
    }
    // Update project-level metadata
    updateProjectMeta(data) {
        Object.assign(this.graph, data);
        this.saveGraph();
    }
    // Get context for the AI - the key function that prevents context loss
    getContextSummary(focusFile) {
        const nodeCount = Object.keys(this.graph.nodes).length;
        const parts = [];
        parts.push(`# Project Knowledge Graph (${nodeCount} files indexed)`);
        parts.push(`**Root:** ${this.graph.projectRoot}`);
        if (this.graph.projectDescription) {
            parts.push(`\n**Project:** ${this.graph.projectDescription}`);
        }
        if (this.graph.techStack.length > 0) {
            parts.push(`**Tech Stack:** ${this.graph.techStack.join(', ')}`);
        }
        if (this.graph.architecture) {
            parts.push(`\n**Architecture:**\n${this.graph.architecture}`);
        }
        if (this.graph.requirements.length > 0) {
            parts.push(`\n**Requirements:**\n${this.graph.requirements.map(r => `- ${r}`).join('\n')}`);
        }
        // File structure summary
        if (nodeCount > 0) {
            parts.push('\n**File Structure:**');
            const grouped = this.groupByDirectory();
            for (const [dir, files] of Object.entries(grouped)) {
                parts.push(`  ${dir}/`);
                for (const file of files.slice(0, 10)) {
                    const node = this.graph.nodes[file];
                    const fnNames = node.functions.slice(0, 5).map(f => f.name).join(', ');
                    parts.push(`    - ${path.basename(file)}${fnNames ? ` [${fnNames}]` : ''}`);
                }
                if (files.length > 10)
                    parts.push(`    ... and ${files.length - 10} more`);
            }
        }
        // Focused context for specific file
        if (focusFile) {
            const rel = path.relative(this.workspaceRoot, focusFile);
            const node = this.graph.nodes[rel];
            if (node) {
                parts.push(`\n**Current File: ${rel}**`);
                parts.push(`Language: ${node.language}`);
                if (node.classes.length > 0) {
                    parts.push(`Classes: ${node.classes.map(c => `${c.name}${c.extends ? ` extends ${c.extends}` : ''}`).join(', ')}`);
                }
                if (node.functions.length > 0) {
                    parts.push(`Functions: ${node.functions.map(f => `${f.isAsync ? 'async ' : ''}${f.name}(${f.params.join(', ')})`).join(', ')}`);
                }
                if (node.imports.length > 0) {
                    parts.push(`Imports from: ${[...new Set(node.imports.map(i => i.source))].join(', ')}`);
                }
                // Related files (files that import or are imported by this file)
                const related = this.graph.edges
                    .filter(e => e.from === rel || e.to === rel)
                    .map(e => e.from === rel ? e.to : e.from)
                    .filter((v, i, a) => a.indexOf(v) === i)
                    .slice(0, 5);
                if (related.length > 0) {
                    parts.push(`Related files: ${related.join(', ')}`);
                }
            }
        }
        // Recent cross-file call relationships
        const callEdges = this.graph.edges.filter(e => e.type === 'calls').slice(0, 20);
        if (callEdges.length > 0) {
            parts.push('\n**Key Function Relationships:**');
            for (const edge of callEdges) {
                parts.push(`  ${path.basename(edge.from)} calls ${edge.symbol}() from ${path.basename(edge.to)}`);
            }
        }
        return parts.join('\n');
    }
    getFileContext(filePath) {
        const rel = path.relative(this.workspaceRoot, filePath);
        const node = this.graph.nodes[rel];
        if (!node)
            return '';
        const parts = [`## File: ${rel}`, `Language: ${node.language}`];
        if (node.classes.length > 0) {
            parts.push('\n### Classes:');
            for (const cls of node.classes) {
                parts.push(`- **${cls.name}**${cls.extends ? ` extends ${cls.extends}` : ''}${cls.implements?.length ? ` implements ${cls.implements.join(', ')}` : ''}`);
                if (cls.methods.length > 0)
                    parts.push(`  Methods: ${cls.methods.join(', ')}`);
            }
        }
        if (node.functions.length > 0) {
            parts.push('\n### Functions:');
            for (const fn of node.functions) {
                parts.push(`- **${fn.name}**(${fn.params.join(', ')})${fn.returnType !== 'void' ? `: ${fn.returnType}` : ''}${fn.isAsync ? ' [async]' : ''}${fn.isExported ? ' [exported]' : ''}`);
            }
        }
        if (node.imports.length > 0) {
            parts.push('\n### Imports:');
            for (const imp of node.imports) {
                parts.push(`- ${imp.imports.join(', ')} from "${imp.source}"`);
            }
        }
        return parts.join('\n');
    }
    groupByDirectory() {
        const grouped = {};
        for (const rel of Object.keys(this.graph.nodes)) {
            const dir = path.dirname(rel) || '.';
            if (!grouped[dir])
                grouped[dir] = [];
            grouped[dir].push(rel);
        }
        return grouped;
    }
    getGraph() { return this.graph; }
    getNodeCount() { return Object.keys(this.graph.nodes).length; }
    addGeneratedFile(relativePath, content, language) {
        const filePath = path.join(this.workspaceRoot, relativePath);
        const node = this.parseFile(content, filePath, relativePath, language, Date.now());
        this.graph.nodes[relativePath] = node;
        this.rebuildEdges();
        this.saveGraph();
    }
    dispose() {
        this.watcher?.dispose();
        clearTimeout(this.updateTimer);
    }
}
exports.KnowledgeGraphService = KnowledgeGraphService;


/***/ },

/***/ "./src/services/OllamaService.ts"
/*!***************************************!*\
  !*** ./src/services/OllamaService.ts ***!
  \***************************************/
(__unused_webpack_module, exports, __webpack_require__) {


var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.OllamaService = void 0;
const http = __importStar(__webpack_require__(/*! http */ "http"));
const https = __importStar(__webpack_require__(/*! https */ "https"));
class OllamaService {
    constructor(baseUrl = 'http://localhost:11434', logger) {
        this.logger = logger ?? (() => { });
        this.parsed = this.parseUrl(baseUrl);
        this.logger(`Ready — ${this.parsed.hostname}:${this.parsed.port}`);
    }
    /**
     * Parse URL and replace 'localhost' with '127.0.0.1'.
     * VS Code extension host is Node.js on Windows where localhost → ::1 (IPv6) first;
     * Ollama only binds IPv4. Using 127.0.0.1 matches what works in plain Node.js.
     */
    parseUrl(url) {
        const m = url.match(/^(https?):\/\/([^:/]+)(?::(\d+))?/);
        if (!m) {
            this.logger(`Bad URL "${url}", falling back to 127.0.0.1:11434`);
            return { hostname: '127.0.0.1', port: 11434, isHttps: false };
        }
        const isHttps = m[1] === 'https';
        const hostname = m[2] === 'localhost' ? '127.0.0.1' : m[2];
        const port = m[3] ? parseInt(m[3], 10) : (isHttps ? 443 : 80);
        return { hostname, port, isHttps };
    }
    updateBaseUrl(url) {
        this.parsed = this.parseUrl(url);
        this.logger(`URL updated → ${this.parsed.hostname}:${this.parsed.port}`);
    }
    async isRunning() {
        try {
            await this.listModels();
            return true;
        }
        catch {
            return false;
        }
    }
    async listModels() {
        this.logger(`GET /api/tags → ${this.parsed.hostname}:${this.parsed.port}`);
        const raw = await this.request('GET', '/api/tags');
        let parsed;
        try {
            parsed = JSON.parse(raw);
        }
        catch {
            throw new Error(`Unexpected response from Ollama: ${raw.substring(0, 120)}`);
        }
        const models = parsed.models ?? [];
        this.logger(`Found ${models.length} model(s): ${models.map(m => m.name).join(', ')}`);
        return models;
    }
    async chat(options, onToken) {
        const streaming = !!onToken;
        const body = JSON.stringify({
            model: options.model,
            messages: options.messages,
            stream: streaming,
            options: {
                temperature: options.temperature ?? 0.7,
                top_p: options.top_p ?? 0.9,
                num_ctx: options.num_ctx ?? 8192
            }
        });
        this.logger(`POST /api/chat model=${options.model} stream=${streaming}`);
        if (streaming && onToken) {
            return this.streamRequest('/api/chat', body, onToken);
        }
        const raw = await this.request('POST', '/api/chat', body);
        const data = JSON.parse(raw);
        return data.message?.content ?? '';
    }
    async pullModel(modelName, onProgress) {
        const body = JSON.stringify({ name: modelName, stream: true });
        await this.streamRequest('/api/pull', body, (chunk) => onProgress?.(chunk));
    }
    // ─── Core HTTP helpers ────────────────────────────────────────────────────
    request(method, path, body) {
        return new Promise((resolve, reject) => {
            const transport = this.parsed.isHttps ? https : http;
            const opts = {
                hostname: this.parsed.hostname,
                port: this.parsed.port,
                path,
                method,
                headers: body
                    ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
                    : {}
            };
            const req = transport.request(opts, (res) => {
                let data = '';
                res.setEncoding('utf8');
                res.on('data', (chunk) => { data += chunk; });
                res.on('end', () => {
                    if (res.statusCode && res.statusCode >= 400) {
                        reject(new Error(`HTTP ${res.statusCode} — ${data.substring(0, 200)}`));
                    }
                    else {
                        resolve(data);
                    }
                });
                res.on('error', reject);
            });
            req.setTimeout(15000, () => {
                req.destroy(new Error(`Ollama timed out (15 s) on ${method} ${path}`));
            });
            req.on('error', (err) => {
                reject(new Error(`${this.parsed.hostname}:${this.parsed.port}${path} → ${err.message}`));
            });
            if (body)
                req.write(body);
            req.end();
        });
    }
    streamRequest(path, body, onToken) {
        return new Promise((resolve, reject) => {
            const transport = this.parsed.isHttps ? https : http;
            const opts = {
                hostname: this.parsed.hostname,
                port: this.parsed.port,
                path,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(body)
                }
            };
            let fullContent = '';
            let lineBuf = '';
            const req = transport.request(opts, (res) => {
                res.setEncoding('utf8');
                res.on('data', (chunk) => {
                    lineBuf += chunk;
                    const lines = lineBuf.split('\n');
                    lineBuf = lines.pop() ?? '';
                    for (const line of lines) {
                        if (!line.trim())
                            continue;
                        try {
                            const tok = JSON.parse(line);
                            const text = tok.message?.content ?? '';
                            if (text) {
                                fullContent += text;
                                onToken(text, false);
                            }
                            if (tok.done) {
                                onToken('', true);
                            }
                        }
                        catch { /* partial line */ }
                    }
                });
                res.on('end', () => resolve(fullContent));
                res.on('error', reject);
            });
            req.on('error', reject);
            req.write(body);
            req.end();
        });
    }
}
exports.OllamaService = OllamaService;


/***/ },

/***/ "./src/services/ProjectManager.ts"
/*!****************************************!*\
  !*** ./src/services/ProjectManager.ts ***!
  \****************************************/
(__unused_webpack_module, exports, __webpack_require__) {


var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.ProjectManager = void 0;
const vscode = __importStar(__webpack_require__(/*! vscode */ "vscode"));
const path = __importStar(__webpack_require__(/*! path */ "path"));
const fs = __importStar(__webpack_require__(/*! fs */ "fs"));
const STATE_FILE = '.ai-assistant/project-state.json';
class ProjectManager {
    constructor(context) {
        this.context = context;
        this.workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '';
        this.statePath = path.join(this.workspaceRoot, STATE_FILE);
        this.state = this.loadState();
    }
    loadState() {
        if (fs.existsSync(this.statePath)) {
            try {
                const raw = fs.readFileSync(this.statePath, 'utf-8');
                return JSON.parse(raw);
            }
            catch { /* fall through */ }
        }
        return this.createEmptyState();
    }
    createEmptyState() {
        const sdlcType = vscode.workspace.getConfiguration('aiAssistant').get('defaultSDLC', 'agile');
        return {
            id: this.generateId(),
            name: '',
            description: '',
            techStack: [],
            targetAudience: '',
            requirements: [],
            architecture: '',
            sdlcState: {
                type: sdlcType,
                currentPhaseId: '',
                completedPhases: [],
                phaseData: {},
                startedAt: Date.now(),
                lastUpdated: Date.now()
            },
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
    }
    saveState() {
        const dir = path.dirname(this.statePath);
        if (!fs.existsSync(dir))
            fs.mkdirSync(dir, { recursive: true });
        this.state.updatedAt = Date.now();
        fs.writeFileSync(this.statePath, JSON.stringify(this.state, null, 2), 'utf-8');
    }
    resetProject(sdlcType) {
        this.state = this.createEmptyState();
        this.state.sdlcState.type = sdlcType;
        this.saveState();
    }
    updateBasicInfo(info) {
        Object.assign(this.state, info);
        this.saveState();
    }
    addRequirement(req) {
        const newReq = { id: this.generateId(), ...req };
        this.state.requirements.push(newReq);
        this.saveState();
        return newReq;
    }
    updateRequirement(id, updates) {
        const idx = this.state.requirements.findIndex(r => r.id === id);
        if (idx >= 0) {
            this.state.requirements[idx] = { ...this.state.requirements[idx], ...updates };
            this.saveState();
        }
    }
    removeRequirement(id) {
        this.state.requirements = this.state.requirements.filter(r => r.id !== id);
        this.saveState();
    }
    updateSDLCState(sdlcState) {
        this.state.sdlcState = sdlcState;
        this.saveState();
    }
    getState() { return this.state; }
    getSummary() {
        const reqs = this.state.requirements;
        const done = reqs.filter(r => r.status === 'done').length;
        const inProg = reqs.filter(r => r.status === 'in-progress').length;
        const parts = [
            `## Project: ${this.state.name || 'Untitled Project'}`,
        ];
        if (this.state.description) {
            parts.push(`**Description:** ${this.state.description}`);
        }
        if (this.state.targetAudience) {
            parts.push(`**Target Audience:** ${this.state.targetAudience}`);
        }
        if (this.state.techStack.length > 0) {
            parts.push(`**Tech Stack:** ${this.state.techStack.join(', ')}`);
        }
        if (this.state.architecture) {
            parts.push(`\n**Architecture:**\n${this.state.architecture}`);
        }
        if (reqs.length > 0) {
            parts.push(`\n**Requirements (${done}/${reqs.length} done, ${inProg} in-progress):**`);
            const highPri = reqs.filter(r => r.priority === 'high');
            for (const req of highPri.slice(0, 10)) {
                const icon = req.status === 'done' ? '✓' : req.status === 'in-progress' ? '→' : '○';
                parts.push(`- [${icon}] **${req.title}** (${req.priority}): ${req.description.substring(0, 100)}`);
            }
            if (reqs.length > 10) {
                parts.push(`... and ${reqs.length - 10} more requirements`);
            }
        }
        return parts.join('\n');
    }
    isInitialized() {
        return !!(this.state.name || this.state.description);
    }
    extractAndUpdateFromConversation(assistantMessage) {
        // Extract tech stack mentions
        const techPatterns = [
            /(?:using|built with|technology stack|tech stack|framework)[:\s]+([^\n.]+)/gi,
            /(?:React|Vue|Angular|Next\.js|Express|FastAPI|Django|Flask|Spring|Laravel)\b/g,
            /(?:TypeScript|JavaScript|Python|Java|Go|Rust|C#|PHP|Ruby)\b/g,
            /(?:PostgreSQL|MySQL|MongoDB|Redis|SQLite|Firebase)\b/g,
            /(?:Docker|Kubernetes|AWS|Azure|GCP|Vercel|Netlify)\b/g
        ];
        const foundTech = new Set(this.state.techStack);
        for (const pattern of techPatterns) {
            const matches = assistantMessage.matchAll(new RegExp(pattern.source, 'gi'));
            for (const match of matches) {
                const tech = match[1] ?? match[0];
                if (tech.length < 30)
                    foundTech.add(tech.trim());
            }
        }
        this.state.techStack = Array.from(foundTech);
        // Extract architecture mentions
        const archPatterns = [
            /architecture[:\s]+([^\n]+)/i,
            /(?:microservices|monolith|serverless|MVC|MVVM|layered|hexagonal)[^\n]*/gi
        ];
        for (const pattern of archPatterns) {
            const match = assistantMessage.match(pattern);
            if (match && !this.state.architecture) {
                this.state.architecture = match[0].substring(0, 300);
                break;
            }
        }
        // Extract project name if not set
        if (!this.state.name) {
            const nameMatch = assistantMessage.match(/project(?:\s+name)?[:\s]+["']?([A-Z][a-zA-Z0-9\s-]+)["']?/i);
            if (nameMatch)
                this.state.name = nameMatch[1].trim().substring(0, 50);
        }
        this.saveState();
    }
    generateId() {
        return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    }
}
exports.ProjectManager = ProjectManager;


/***/ },

/***/ "./src/services/SDLCService.ts"
/*!*************************************!*\
  !*** ./src/services/SDLCService.ts ***!
  \*************************************/
(__unused_webpack_module, exports, __webpack_require__) {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.SDLCService = void 0;
const AgileSDLC_1 = __webpack_require__(/*! ../sdlc/AgileSDLC */ "./src/sdlc/AgileSDLC.ts");
const WaterfallSDLC_1 = __webpack_require__(/*! ../sdlc/WaterfallSDLC */ "./src/sdlc/WaterfallSDLC.ts");
const ScrumSDLC_1 = __webpack_require__(/*! ../sdlc/ScrumSDLC */ "./src/sdlc/ScrumSDLC.ts");
const KanbanSDLC_1 = __webpack_require__(/*! ../sdlc/KanbanSDLC */ "./src/sdlc/KanbanSDLC.ts");
const SDLC_REGISTRY = {
    agile: AgileSDLC_1.AgileSDLC,
    waterfall: WaterfallSDLC_1.WaterfallSDLC,
    scrum: ScrumSDLC_1.ScrumSDLC,
    kanban: KanbanSDLC_1.KanbanSDLC,
    spiral: AgileSDLC_1.AgileSDLC // fallback to Agile for spiral (similar iterative approach)
};
class SDLCService {
    constructor(type = 'agile', savedState) {
        this.currentSDLC = SDLC_REGISTRY[type];
        this.state = savedState ?? this.createInitialState(type);
    }
    createInitialState(type) {
        const firstPhase = SDLC_REGISTRY[type].phases[0];
        return {
            type,
            currentPhaseId: firstPhase.id,
            completedPhases: [],
            phaseData: {},
            startedAt: Date.now(),
            lastUpdated: Date.now()
        };
    }
    switchSDLC(type) {
        this.currentSDLC = SDLC_REGISTRY[type];
        this.state = this.createInitialState(type);
    }
    getAvailableSDLCs() {
        return Object.entries(SDLC_REGISTRY).map(([type, def]) => ({
            type: type,
            name: def.name,
            description: def.description
        }));
    }
    getCurrentPhase() {
        return this.currentSDLC.phases.find(p => p.id === this.state.currentPhaseId);
    }
    getAllPhases() {
        return this.currentSDLC.phases;
    }
    getSystemPrompt() {
        return this.currentSDLC.getSystemPrompt(this.state);
    }
    getPhasePrompt(projectContext) {
        return this.currentSDLC.getPhasePrompt(this.state.currentPhaseId, projectContext);
    }
    advancePhase() {
        const current = this.getCurrentPhase();
        if (!current?.nextPhase)
            return false;
        if (!this.state.completedPhases.includes(this.state.currentPhaseId)) {
            this.state.completedPhases.push(this.state.currentPhaseId);
        }
        if (!this.state.phaseData[this.state.currentPhaseId]) {
            this.state.phaseData[this.state.currentPhaseId] = {
                phaseId: this.state.currentPhaseId,
                responses: [],
                artifacts: [],
                completedAt: Date.now(),
                notes: ''
            };
        }
        this.state.phaseData[this.state.currentPhaseId].completedAt = Date.now();
        this.state.currentPhaseId = current.nextPhase;
        this.state.lastUpdated = Date.now();
        return true;
    }
    goToPhase(phaseId) {
        const phase = this.currentSDLC.phases.find(p => p.id === phaseId);
        if (!phase)
            return false;
        this.state.currentPhaseId = phaseId;
        this.state.lastUpdated = Date.now();
        return true;
    }
    recordPhaseArtifact(artifact) {
        const phaseId = this.state.currentPhaseId;
        if (!this.state.phaseData[phaseId]) {
            this.state.phaseData[phaseId] = { phaseId, responses: [], artifacts: [], notes: '' };
        }
        this.state.phaseData[phaseId].artifacts.push(artifact);
        this.state.lastUpdated = Date.now();
    }
    recordPhaseResponse(response) {
        const phaseId = this.state.currentPhaseId;
        if (!this.state.phaseData[phaseId]) {
            this.state.phaseData[phaseId] = { phaseId, responses: [], artifacts: [], notes: '' };
        }
        this.state.phaseData[phaseId].responses.push(response.substring(0, 500));
        this.state.lastUpdated = Date.now();
    }
    getProgress() {
        const total = this.currentSDLC.phases.length;
        const currentIndex = this.currentSDLC.phases.findIndex(p => p.id === this.state.currentPhaseId);
        const current = Math.max(0, currentIndex);
        return {
            current: current + 1,
            total,
            percentage: Math.round((current / total) * 100),
            phaseName: this.getCurrentPhase()?.name ?? ''
        };
    }
    getSDLCName() { return this.currentSDLC.name; }
    getSDLCType() { return this.state.type; }
    getState() { return this.state; }
    setState(state) {
        this.state = state;
        this.currentSDLC = SDLC_REGISTRY[state.type];
    }
    buildContextString() {
        const phase = this.getCurrentPhase();
        const progress = this.getProgress();
        const completedData = this.state.completedPhases
            .map(id => {
            const p = this.currentSDLC.phases.find(ph => ph.id === id);
            const data = this.state.phaseData[id];
            return p ? `- ${p.name} (completed)${data?.artifacts.length ? `: artifacts [${data.artifacts.slice(-3).join(', ')}]` : ''}` : '';
        })
            .filter(Boolean)
            .join('\n');
        return `## SDLC Context
**Methodology:** ${this.currentSDLC.name}
**Current Phase:** ${phase?.name ?? 'Unknown'} (${progress.current}/${progress.total})
**Progress:** ${progress.percentage}%

${completedData ? `**Completed Phases:**\n${completedData}` : ''}

**Current Phase Objectives:**
${phase?.objectives.map(o => `- ${o}`).join('\n') ?? ''}

**Expected Deliverables:**
${phase?.deliverables.map(d => `- ${d}`).join('\n') ?? ''}`;
    }
}
exports.SDLCService = SDLCService;


/***/ },

/***/ "vscode"
/*!*************************!*\
  !*** external "vscode" ***!
  \*************************/
(module) {

module.exports = require("vscode");

/***/ },

/***/ "fs"
/*!*********************!*\
  !*** external "fs" ***!
  \*********************/
(module) {

module.exports = require("fs");

/***/ },

/***/ "http"
/*!***********************!*\
  !*** external "http" ***!
  \***********************/
(module) {

module.exports = require("http");

/***/ },

/***/ "https"
/*!************************!*\
  !*** external "https" ***!
  \************************/
(module) {

module.exports = require("https");

/***/ },

/***/ "path"
/*!***********************!*\
  !*** external "path" ***!
  \***********************/
(module) {

module.exports = require("path");

/***/ }

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		if (!(moduleId in __webpack_modules__)) {
/******/ 			delete __webpack_module_cache__[moduleId];
/******/ 			var e = new Error("Cannot find module '" + moduleId + "'");
/******/ 			e.code = 'MODULE_NOT_FOUND';
/******/ 			throw e;
/******/ 		}
/******/ 		__webpack_modules__[moduleId].call(module.exports, module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
/******/ 	
/******/ 	// startup
/******/ 	// Load entry module and return exports
/******/ 	// This entry module is referenced by other modules so it can't be inlined
/******/ 	var __webpack_exports__ = __webpack_require__("./src/extension.ts");
/******/ 	module.exports = __webpack_exports__;
/******/ 	
/******/ })()
;
//# sourceMappingURL=extension.js.map