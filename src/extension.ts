import * as vscode from 'vscode';
import { ChatPanel } from './panels/ChatPanel';
import { KnowledgeGraphService } from './services/KnowledgeGraphService';
import { ProjectManager } from './services/ProjectManager';

let knowledgeGraph: KnowledgeGraphService | undefined;
let projectManager: ProjectManager | undefined;

export function activate(context: vscode.ExtensionContext): void {
  // Initialize core services
  projectManager = new ProjectManager(context);
  knowledgeGraph = new KnowledgeGraphService(context);

  // Register commands
  context.subscriptions.push(
    vscode.commands.registerCommand('aiAssistant.openChat', () => {
      ChatPanel.createOrShow(context, projectManager!, knowledgeGraph!);
    }),

    vscode.commands.registerCommand('aiAssistant.rebuildKnowledgeGraph', async () => {
      if (!knowledgeGraph) return;
      await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: 'AI Assistant: Rebuilding knowledge graph...', cancellable: false },
        async () => {
          await knowledgeGraph!.buildFullGraph();
        }
      );
      vscode.window.showInformationMessage(`Knowledge graph rebuilt: ${knowledgeGraph.getNodeCount()} files indexed`);
    }),

    vscode.commands.registerCommand('aiAssistant.showKnowledgeGraph', () => {
      if (!knowledgeGraph) return;
      const summary = knowledgeGraph.getContextSummary();
      const panel = vscode.window.createOutputChannel('AI Assistant - Knowledge Graph');
      panel.appendLine(summary);
      panel.show();
    }),

    vscode.commands.registerCommand('aiAssistant.newProject', () => {
      ChatPanel.createOrShow(context, projectManager!, knowledgeGraph!);
    }),

    vscode.commands.registerCommand('aiAssistant.exportProject', () => {
      if (!knowledgeGraph || !projectManager) return;
      const graph = knowledgeGraph.getGraph();
      const project = projectManager.getState();
      const export_ = JSON.stringify({ project, knowledgeGraph: graph }, null, 2);
      vscode.workspace.openTextDocument({ content: export_, language: 'json' })
        .then(doc => vscode.window.showTextDocument(doc));
    })
  );

  // Auto-open the chat panel on startup
  const config = vscode.workspace.getConfiguration('aiAssistant');
  const autoOpen = config.get<boolean>('autoOpen', true);
  if (autoOpen) {
    ChatPanel.createOrShow(context, projectManager, knowledgeGraph);
  }

  // Trigger initial knowledge graph build if workspace exists and graph is empty
  if (vscode.workspace.workspaceFolders && knowledgeGraph.getNodeCount() === 0) {
    knowledgeGraph.buildFullGraph().catch(() => { /* non-critical */ });
  }

  // Status bar item
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.text = '$(robot) AI Assistant';
  statusBar.tooltip = 'Open AI Coding Assistant';
  statusBar.command = 'aiAssistant.openChat';
  statusBar.show();
  context.subscriptions.push(statusBar);

  // React to configuration changes
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration('aiAssistant.ollamaUrl') && knowledgeGraph) {
        // URL change handled inside ChatPanel
      }
    })
  );
}

export function deactivate(): void {
  knowledgeGraph?.dispose();
}
