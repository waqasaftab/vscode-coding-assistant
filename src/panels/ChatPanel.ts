import * as vscode from 'vscode';
import { OllamaService, ChatMessage } from '../services/OllamaService';
import { KnowledgeGraphService } from '../services/KnowledgeGraphService';
import { SDLCService } from '../services/SDLCService';
import { SDLCType } from '../sdlc/types';
import { ProjectManager } from '../services/ProjectManager';
import { CodeGenerator } from '../services/CodeGenerator';

interface WebviewMessage {
  type: string;
  payload?: unknown;
}

export class ChatPanel {
  public static currentPanel: ChatPanel | undefined;
  private static readonly viewType = 'aiCodingAssistant';
  private static readonly outputChannel = vscode.window.createOutputChannel('AI Coding Assistant');

  private readonly panel: vscode.WebviewPanel;
  private readonly ollama: OllamaService;
  private readonly knowledgeGraph: KnowledgeGraphService;
  private readonly projectManager: ProjectManager;
  private sdlcService: SDLCService;
  private codeGenerator: CodeGenerator;
  private chatHistory: ChatMessage[] = [];
  private selectedModel = '';
  private disposables: vscode.Disposable[] = [];

  private log(msg: string): void {
    const ts = new Date().toISOString().substring(11, 23);
    ChatPanel.outputChannel.appendLine(`[${ts}] ${msg}`);
  }

  public static createOrShow(
    context: vscode.ExtensionContext,
    projectManager: ProjectManager,
    knowledgeGraph: KnowledgeGraphService
  ): void {
    const column = vscode.ViewColumn.Beside;

    if (ChatPanel.currentPanel) {
      ChatPanel.currentPanel.panel.reveal(column);
      return;
    }

    const config = vscode.workspace.getConfiguration('aiAssistant');
    const ollamaUrl = config.get<string>('ollamaUrl', 'http://localhost:11434');
    const defaultSDLC = config.get<SDLCType>('defaultSDLC', 'agile');

    const panel = vscode.window.createWebviewPanel(
      ChatPanel.viewType,
      'AI Coding Assistant',
      column,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [context.extensionUri]
      }
    );

    ChatPanel.currentPanel = new ChatPanel(panel, context, ollamaUrl, defaultSDLC, projectManager, knowledgeGraph);
  }

  private constructor(
    panel: vscode.WebviewPanel,
    private readonly context: vscode.ExtensionContext,
    ollamaUrl: string,
    sdlcType: SDLCType,
    projectManager: ProjectManager,
    knowledgeGraph: KnowledgeGraphService
  ) {
    this.panel = panel;
    this.projectManager = projectManager;
    this.knowledgeGraph = knowledgeGraph;

    this.log(`Initialising. Ollama URL: ${ollamaUrl}`);
    this.ollama = new OllamaService(ollamaUrl, (msg) => this.log(`[Ollama] ${msg}`));
    this.sdlcService = new SDLCService(sdlcType, projectManager.getState().sdlcState || undefined);
    this.codeGenerator = new CodeGenerator(this.ollama, knowledgeGraph, this.sdlcService, projectManager);

    // Set the webview HTML
    this.panel.webview.html = this.getHtml();
    this.panel.iconPath = new vscode.ThemeIcon('robot');

    // Handle messages from webview
    this.panel.webview.onDidReceiveMessage(
      (msg: WebviewMessage) => this.handleWebviewMessage(msg),
      null,
      this.disposables
    );

    // Cleanup
    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
    // initializeWebview() is triggered by the 'webview-ready' message from the webview script
  }

  private async initializeWebview(): Promise<void> {
    this.log('initializeWebview called — fetching models...');
    ChatPanel.outputChannel.show(true);          // auto-open Output panel so errors are visible
    let models: string[] = [];
    let ollamaRunning = false;
    let ollamaError = '';

    try {
      const modelList = await this.ollama.listModels();
      models = modelList.map(m => m.name);
      ollamaRunning = true;
      this.log(`Models loaded: ${models.join(', ')}`);
      const config = vscode.workspace.getConfiguration('aiAssistant');
      const defaultModel = config.get<string>('defaultModel', '');
      this.selectedModel = defaultModel || (models[0] ?? '');
    } catch (err) {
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

  private sendWelcomeMessage(): void {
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

  private async handleWebviewMessage(msg: WebviewMessage): Promise<void> {
    switch (msg.type) {
      case 'webview-ready':
        // Webview signals it has fully loaded — safe to send init data now
        await this.initializeWebview();
        break;

      case 'send-message':
        await this.handleUserMessage(msg.payload as { content: string });
        break;

      case 'get-models':
        await this.refreshModels();
        break;

      case 'set-model':
        this.selectedModel = (msg.payload as { model: string }).model;
        break;

      case 'set-sdlc':
        await this.handleSDLCChange((msg.payload as { sdlcType: SDLCType }).sdlcType);
        break;

      case 'advance-phase':
        this.handleAdvancePhase();
        break;

      case 'go-to-phase':
        this.handleGoToPhase((msg.payload as { phaseId: string }).phaseId);
        break;

      case 'rebuild-knowledge-graph':
        await this.handleRebuildKnowledgeGraph();
        break;

      case 'new-project':
        await this.handleNewProject();
        break;

      case 'copy-code':
        await vscode.env.clipboard.writeText((msg.payload as { code: string }).code);
        vscode.window.showInformationMessage('Code copied to clipboard');
        break;

      case 'open-file':
        await this.handleOpenFile((msg.payload as { path: string }).path);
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

  private async handleTestConnection(): Promise<void> {
    const config = vscode.workspace.getConfiguration('aiAssistant');
    const url = config.get<string>('ollamaUrl', 'http://localhost:11434');
    this.log(`Testing connection to ${url} ...`);
    ChatPanel.outputChannel.show(true);
    try {
      const models = await this.ollama.listModels();
      const names = models.map(m => m.name).join(', ') || '(none)';
      this.postMessage({ type: 'models-update', payload: { models: models.map(m => m.name), running: true } });
      this.postMessage({ type: 'info', payload: { message: `Connected! ${models.length} model(s): ${names}` } });
      this.log(`Test OK: ${names}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.postMessage({ type: 'ollama-status', payload: { running: false, message: msg } });
      this.log(`Test FAILED: ${msg}`);
      vscode.window.showErrorMessage(`Ollama connection failed: ${msg}`, 'Open Output').then(choice => {
        if (choice === 'Open Output') ChatPanel.outputChannel.show();
      });
    }
  }

  private async handleUserMessage(payload: { content: string }): Promise<void> {
    const userContent = payload.content.trim();
    if (!userContent) return;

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

      const result = await this.codeGenerator.generate(
        userContent,
        this.chatHistory.slice(0, -1), // exclude the message we just added
        this.selectedModel,
        (token, done) => {
          streamBuffer += token;
          this.postMessage({ type: 'stream-token', payload: { token, done } });
        }
      );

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

    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.postMessage({ type: 'error', payload: { message: `Generation failed: ${message}` } });
    } finally {
      this.postMessage({ type: 'thinking', payload: { active: false } });
    }
  }

  private async refreshModels(): Promise<void> {
    try {
      const modelList = await this.ollama.listModels();
      const models = modelList.map(m => m.name);
      this.postMessage({ type: 'models-update', payload: { models, running: true } });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.postMessage({
        type: 'ollama-status',
        payload: { running: false, message: `Ollama error: ${message}` }
      });
    }
  }

  private async handleSDLCChange(sdlcType: SDLCType): Promise<void> {
    const choice = await vscode.window.showQuickPick(
      ['Switch SDLC (keeps project data)', 'Switch & Reset Project'],
      { placeHolder: `Switch to ${sdlcType}?` }
    );

    if (!choice) return;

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

  private handleAdvancePhase(): void {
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
    } else {
      this.postMessage({
        type: 'info',
        payload: { message: 'Already at the final phase or no next phase defined.' }
      });
    }
  }

  private handleGoToPhase(phaseId: string): void {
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

  private async handleRebuildKnowledgeGraph(): Promise<void> {
    this.postMessage({ type: 'thinking', payload: { active: true, message: 'Rebuilding knowledge graph...' } });
    try {
      await this.knowledgeGraph.buildFullGraph();
      this.postMessage({
        type: 'knowledge-update',
        payload: { nodeCount: this.knowledgeGraph.getNodeCount(), rebuilt: true }
      });
      vscode.window.showInformationMessage(`Knowledge graph rebuilt: ${this.knowledgeGraph.getNodeCount()} files indexed`);
    } catch (err) {
      this.postMessage({ type: 'error', payload: { message: `Failed to rebuild: ${String(err)}` } });
    } finally {
      this.postMessage({ type: 'thinking', payload: { active: false } });
    }
  }

  private async handleNewProject(): Promise<void> {
    const confirm = await vscode.window.showWarningMessage(
      'Start a new project? This will clear current project state and chat history.',
      'Confirm', 'Cancel'
    );
    if (confirm !== 'Confirm') return;

    const sdlcType = this.sdlcService.getSDLCType();
    this.projectManager.resetProject(sdlcType);
    this.sdlcService.switchSDLC(sdlcType);
    this.chatHistory = [];

    this.postMessage({ type: 'project-reset', payload: {} });
    await this.initializeWebview();
  }

  private async handleOpenFile(filePath: string): Promise<void> {
    try {
      const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '';
      const fullPath = filePath.startsWith('/') ? filePath : `${workspaceRoot}/${filePath}`;
      const uri = vscode.Uri.file(fullPath);
      const doc = await vscode.workspace.openTextDocument(uri);
      await vscode.window.showTextDocument(doc);
    } catch { /* file might not exist yet */ }
  }

  private postMessage(msg: WebviewMessage): void {
    this.panel.webview.postMessage(msg);
  }

  private getHtml(): string {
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

  private dispose(): void {
    ChatPanel.currentPanel = undefined;
    this.panel.dispose();
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
  }
}
