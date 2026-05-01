import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { OllamaService, ChatMessage } from './OllamaService';
import { KnowledgeGraphService } from './KnowledgeGraphService';
import { SDLCService } from './SDLCService';
import { ProjectManager } from './ProjectManager';

export interface CodeBlock {
  language: string;
  filename: string;
  content: string;
}

export interface GenerationResult {
  codeBlocks: CodeBlock[];
  explanation: string;
  filesWritten: string[];
  errors: string[];
}

export type OnTokenFn = (token: string, done: boolean) => void;

const LANGUAGE_EXTENSIONS: Record<string, string> = {
  typescript: '.ts', javascript: '.js', python: '.py',
  java: '.java', go: '.go', csharp: '.cs', rust: '.rs',
  ruby: '.rb', php: '.php', html: '.html', css: '.css',
  scss: '.scss', json: '.json', yaml: '.yaml', yml: '.yml',
  markdown: '.md', sql: '.sql', bash: '.sh', shell: '.sh'
};

export class CodeGenerator {
  constructor(
    private ollama: OllamaService,
    private knowledgeGraph: KnowledgeGraphService,
    private sdlcService: SDLCService,
    private projectManager: ProjectManager
  ) {}

  buildSystemPrompt(): string {
    const sdlcPrompt = this.sdlcService.getSystemPrompt();
    const projectSummary = this.projectManager.getSummary();
    const knowledgeSummary = this.knowledgeGraph.getContextSummary(
      vscode.window.activeTextEditor?.document.uri.fsPath
    );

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

  async buildMessages(userMessage: string, chatHistory: ChatMessage[]): Promise<ChatMessage[]> {
    const systemPrompt = this.buildSystemPrompt();
    const sdlcContext = this.sdlcService.buildContextString();
    const phasePrompt = this.sdlcService.getPhasePrompt(
      `${this.projectManager.getSummary()}\n\n${sdlcContext}`
    );

    // Include active file context
    const activeFile = vscode.window.activeTextEditor?.document.uri.fsPath;
    const activeFileContext = activeFile
      ? `\n\nCurrently open file:\n${this.knowledgeGraph.getFileContext(activeFile)}`
      : '';

    const fullSystem = `${systemPrompt}${activeFileContext}\n\n${phasePrompt}`;

    const messages: ChatMessage[] = [
      { role: 'system', content: fullSystem },
      ...chatHistory.slice(-20), // keep last 20 messages for context
      { role: 'user', content: userMessage }
    ];

    return messages;
  }

  async generate(
    userMessage: string,
    chatHistory: ChatMessage[],
    model: string,
    onToken?: OnTokenFn
  ): Promise<GenerationResult> {
    const messages = await this.buildMessages(userMessage, chatHistory);
    const config = vscode.workspace.getConfiguration('aiAssistant');
    const stream = config.get<boolean>('streamResponses', true);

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
        if (!done) fullResponse += token;
      });
    } else {
      fullResponse = await this.ollama.chat({ model, messages, stream: false });
    }

    // Record the response in SDLC tracking
    this.sdlcService.recordPhaseResponse(fullResponse);

    // Extract and write code blocks
    const codeBlocks = this.extractCodeBlocks(fullResponse);
    const result: GenerationResult = {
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
          } catch (err) {
            result.errors.push(`Failed to write ${block.filename}: ${String(err)}`);
          }
        }
      }
    }

    // Extract project metadata from the response
    this.projectManager.extractAndUpdateFromConversation(fullResponse);

    return result;
  }

  private extractCodeBlocks(response: string): CodeBlock[] {
    const blocks: CodeBlock[] = [];
    // Match ```language\n// FILE: path\ncode``` pattern
    const fullPattern = /```(\w+)[\s\S]*?\/\/\s*FILE:\s*([^\n]+)\n([\s\S]*?)```/g;
    let m: RegExpExecArray | null;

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

  private extractExplanation(response: string): string {
    // Remove code blocks to get explanation text
    return response.replace(/```[\s\S]*?```/g, '[code block]').trim();
  }

  private async writeCodeFile(block: CodeBlock, workspaceRoot: string): Promise<void> {
    const filePath = path.join(workspaceRoot, block.filename);
    const dir = path.dirname(filePath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Check if file exists and ask user if it should be overwritten
    if (fs.existsSync(filePath)) {
      const choice = await vscode.window.showQuickPick(
        ['Overwrite', 'Skip', 'View Diff'],
        { placeHolder: `File already exists: ${block.filename}. What to do?` }
      );
      if (choice === 'Skip') return;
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

  getContextSizeEstimate(): number {
    const systemPrompt = this.buildSystemPrompt();
    // Rough token estimate: 4 chars ≈ 1 token
    return Math.round(systemPrompt.length / 4);
  }
}
