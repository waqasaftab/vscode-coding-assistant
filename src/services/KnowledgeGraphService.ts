import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

export interface FunctionInfo {
  name: string;
  params: string[];
  returnType: string;
  startLine: number;
  calledFunctions: string[];
  isExported: boolean;
  isAsync: boolean;
}

export interface ClassInfo {
  name: string;
  methods: string[];
  extends?: string;
  implements?: string[];
  startLine: number;
  isExported: boolean;
}

export interface ImportInfo {
  source: string;
  imports: string[];
  isDefault: boolean;
}

export interface KnowledgeNode {
  filePath: string;
  relativePath: string;
  language: string;
  functions: FunctionInfo[];
  classes: ClassInfo[];
  imports: ImportInfo[];
  exports: string[];
  variables: string[];
  lastModified: number;
  fileHash: string;
  description: string;
}

export interface GraphEdge {
  from: string;
  to: string;
  type: 'imports' | 'calls' | 'extends' | 'implements' | 'uses';
  symbol: string;
}

export interface KnowledgeGraph {
  version: string;
  projectRoot: string;
  projectDescription: string;
  requirements: string[];
  architecture: string;
  techStack: string[];
  nodes: Record<string, KnowledgeNode>;
  edges: GraphEdge[];
  lastFullBuild: number;
  lastUpdated: number;
  sdlcPhase: string;
  sdlcType: string;
}

const GRAPH_FILE = '.ai-assistant/knowledge-graph.json';
const SUPPORTED_EXTENSIONS: Record<string, string> = {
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

export class KnowledgeGraphService {
  private graph: KnowledgeGraph;
  private workspaceRoot: string;
  private graphPath: string;
  private watcher?: vscode.FileSystemWatcher;
  private pendingUpdates = new Set<string>();
  private updateTimer?: ReturnType<typeof setTimeout>;

  constructor(private context: vscode.ExtensionContext) {
    this.workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '';
    this.graphPath = path.join(this.workspaceRoot, GRAPH_FILE);
    this.graph = this.createEmptyGraph();
    this.loadGraph();
    this.setupFileWatcher();
  }

  private createEmptyGraph(): KnowledgeGraph {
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

  private loadGraph(): void {
    if (!fs.existsSync(this.graphPath)) return;
    try {
      const raw = fs.readFileSync(this.graphPath, 'utf-8');
      this.graph = JSON.parse(raw) as KnowledgeGraph;
    } catch { /* start fresh */ }
  }

  saveGraph(): void {
    const dir = path.dirname(this.graphPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    this.graph.lastUpdated = Date.now();
    fs.writeFileSync(this.graphPath, JSON.stringify(this.graph, null, 2), 'utf-8');
  }

  private setupFileWatcher(): void {
    if (!this.workspaceRoot) return;
    const config = vscode.workspace.getConfiguration('aiAssistant');
    if (!config.get<boolean>('autoUpdateKnowledgeGraph', true)) return;

    this.watcher = vscode.workspace.createFileSystemWatcher('**/*.{ts,tsx,js,jsx,py,java,go,cs,rs,rb,php}');
    this.watcher.onDidChange(uri => this.scheduleUpdate(uri.fsPath));
    this.watcher.onDidCreate(uri => this.scheduleUpdate(uri.fsPath));
    this.watcher.onDidDelete(uri => this.removeNode(uri.fsPath));
    this.context.subscriptions.push(this.watcher);
  }

  private scheduleUpdate(filePath: string): void {
    this.pendingUpdates.add(filePath);
    clearTimeout(this.updateTimer);
    this.updateTimer = setTimeout(() => this.processPendingUpdates(), 2000);
  }

  private async processPendingUpdates(): Promise<void> {
    for (const filePath of this.pendingUpdates) {
      await this.updateNode(filePath);
    }
    this.pendingUpdates.clear();
    this.rebuildEdges();
    this.saveGraph();
  }

  private removeNode(filePath: string): void {
    const rel = path.relative(this.workspaceRoot, filePath);
    delete this.graph.nodes[rel];
    this.graph.edges = this.graph.edges.filter(e => e.from !== rel && e.to !== rel);
    this.saveGraph();
  }

  async buildFullGraph(): Promise<void> {
    if (!this.workspaceRoot) return;
    const config = vscode.workspace.getConfiguration('aiAssistant');
    const maxFiles = config.get<number>('knowledgeGraphMaxFiles', 500);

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

  private async getAllSourceFiles(limit: number): Promise<string[]> {
    const files: string[] = [];
    const walk = (dir: string): void => {
      if (files.length >= limit) return;
      let entries: fs.Dirent[];
      try { entries = fs.readdirSync(dir, { withFileTypes: true }); }
      catch { return; }

      for (const entry of entries) {
        if (files.length >= limit) return;
        if (entry.isDirectory()) {
          if (!IGNORE_DIRS.has(entry.name)) walk(path.join(dir, entry.name));
        } else {
          const ext = path.extname(entry.name).toLowerCase();
          if (SUPPORTED_EXTENSIONS[ext]) files.push(path.join(dir, entry.name));
        }
      }
    };

    walk(this.workspaceRoot);
    return files;
  }

  private async updateNode(filePath: string): Promise<void> {
    if (!fs.existsSync(filePath)) return;
    const ext = path.extname(filePath).toLowerCase();
    const language = SUPPORTED_EXTENSIONS[ext];
    if (!language) return;

    const ignoreCheck = filePath.split(path.sep).some(part => IGNORE_DIRS.has(part));
    if (ignoreCheck) return;

    let content: string;
    try { content = fs.readFileSync(filePath, 'utf-8'); }
    catch { return; }

    const stat = fs.statSync(filePath);
    const rel = path.relative(this.workspaceRoot, filePath);

    const node = this.parseFile(content, filePath, rel, language, stat.mtimeMs);
    this.graph.nodes[rel] = node;
  }

  private parseFile(content: string, filePath: string, relativePath: string, language: string, mtime: number): KnowledgeNode {
    const node: KnowledgeNode = {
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
    } else if (language === 'python') {
      this.parsePython(content, node);
    } else if (language === 'java') {
      this.parseJava(content, node);
    } else if (language === 'go') {
      this.parseGo(content, node);
    }

    return node;
  }

  private parseTS(content: string, node: KnowledgeNode): void {
    // Imports
    const importRe = /import\s+(?:type\s+)?(?:(\w+)|(?:\{([^}]+)\})|(?:(\w+),\s*\{([^}]+)\})|\*\s+as\s+(\w+))\s+from\s+['"]([^'"]+)['"]/g;
    let m: RegExpExecArray | null;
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
      const existing = node.functions.find(f => f.name === m![1]);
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
      if (!node.functions.find(f => f.name === m![1]) && !node.exports.includes(m[1])) {
        node.variables.push(m[1]);
      }
    }

    // Generate description from file
    const firstComment = content.match(/^\/\*\*?([\s\S]*?)\*\//);
    if (firstComment) {
      node.description = firstComment[1].replace(/\s*\*\s*/g, ' ').trim().substring(0, 200);
    } else {
      const parts = path.basename(node.filePath, path.extname(node.filePath)).split(/[-_]/);
      node.description = `${parts.join(' ')} module (${node.language})`;
    }
  }

  private extractClassMethods(content: string, classStart: number): string[] {
    const methods: string[] = [];
    const classContent = content.substring(classStart, classStart + 2000);
    const methodRe = /(?:public|private|protected|static|async|override)?\s*(?:async\s+)?(\w+)\s*\([^)]*\)\s*(?::\s*[\w<>[\]|&\s]+)?\s*\{/g;
    let m: RegExpExecArray | null;
    while ((m = methodRe.exec(classContent)) !== null) {
      if (!['if', 'for', 'while', 'switch', 'catch'].includes(m[1])) {
        methods.push(m[1]);
      }
    }
    return methods;
  }

  private extractFunctionCalls(content: string, fnStart: number): string[] {
    const calls = new Set<string>();
    const fnBody = content.substring(fnStart, fnStart + 1000);
    const callRe = /(?:await\s+)?(\w+)\s*\(/g;
    const keywords = new Set(['if', 'for', 'while', 'switch', 'catch', 'function', 'class', 'return', 'typeof', 'instanceof', 'new']);
    let m: RegExpExecArray | null;
    while ((m = callRe.exec(fnBody)) !== null) {
      if (!keywords.has(m[1]) && m[1].length > 2) calls.add(m[1]);
    }
    return Array.from(calls);
  }

  private parsePython(content: string, node: KnowledgeNode): void {
    const lines = content.split('\n');

    // Imports
    const importRe = /^(?:from\s+(\S+)\s+)?import\s+(.+)/;
    lines.forEach(line => {
      const m = line.match(importRe);
      if (!m) return;
      const source = m[1] ?? '';
      const imports = m[2].split(',').map(s => s.trim().split(' as ')[0].trim());
      node.imports.push({ source, imports, isDefault: false });
    });

    // Functions
    const fnRe = /^(\s*)def\s+(\w+)\s*\(([^)]*)\)/gm;
    let m: RegExpExecArray | null;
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

  private parseJava(content: string, node: KnowledgeNode): void {
    // Classes
    const classRe = /(?:public\s+)?(?:abstract\s+)?class\s+(\w+)(?:\s+extends\s+(\w+))?(?:\s+implements\s+([\w,\s]+))?\s*\{/g;
    let m: RegExpExecArray | null;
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
      node.imports.push({ source: m[1], imports: [m[1].split('.').pop()!], isDefault: false });
    }
  }

  private parseGo(content: string, node: KnowledgeNode): void {
    // Functions
    const fnRe = /func\s+(?:\(\w+\s+\*?\w+\)\s+)?(\w+)\s*\([^)]*\)/g;
    let m: RegExpExecArray | null;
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
      node.imports.push({ source: m[2], imports: [m[1] || m[2].split('/').pop()!], isDefault: false });
    }
  }

  private rebuildEdges(): void {
    this.graph.edges = [];
    const nodesByExport = new Map<string, string[]>();

    // Build lookup: symbol -> files that export it
    for (const [rel, node] of Object.entries(this.graph.nodes)) {
      for (const exp of node.exports) {
        if (!nodesByExport.has(exp)) nodesByExport.set(exp, []);
        nodesByExport.get(exp)!.push(rel);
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

  private resolveImport(source: string, fromFile: string): string | null {
    if (!source.startsWith('.')) return null;
    const fromDir = path.dirname(fromFile);
    const resolved = path.normalize(path.join(fromDir, source));
    const exts = ['.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.js'];
    for (const ext of exts) {
      const candidate = resolved + ext;
      if (this.graph.nodes[candidate]) return candidate;
    }
    return resolved;
  }

  private simpleHash(content: string): string {
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      hash = ((hash << 5) - hash) + content.charCodeAt(i);
      hash |= 0;
    }
    return hash.toString(16);
  }

  // Update project-level metadata
  updateProjectMeta(data: Partial<Pick<KnowledgeGraph, 'projectDescription' | 'requirements' | 'architecture' | 'techStack' | 'sdlcPhase' | 'sdlcType'>>): void {
    Object.assign(this.graph, data);
    this.saveGraph();
  }

  // Get context for the AI - the key function that prevents context loss
  getContextSummary(focusFile?: string): string {
    const nodeCount = Object.keys(this.graph.nodes).length;
    const parts: string[] = [];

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
        if (files.length > 10) parts.push(`    ... and ${files.length - 10} more`);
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

  getFileContext(filePath: string): string {
    const rel = path.relative(this.workspaceRoot, filePath);
    const node = this.graph.nodes[rel];
    if (!node) return '';

    const parts: string[] = [`## File: ${rel}`, `Language: ${node.language}`];

    if (node.classes.length > 0) {
      parts.push('\n### Classes:');
      for (const cls of node.classes) {
        parts.push(`- **${cls.name}**${cls.extends ? ` extends ${cls.extends}` : ''}${cls.implements?.length ? ` implements ${cls.implements.join(', ')}` : ''}`);
        if (cls.methods.length > 0) parts.push(`  Methods: ${cls.methods.join(', ')}`);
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

  private groupByDirectory(): Record<string, string[]> {
    const grouped: Record<string, string[]> = {};
    for (const rel of Object.keys(this.graph.nodes)) {
      const dir = path.dirname(rel) || '.';
      if (!grouped[dir]) grouped[dir] = [];
      grouped[dir].push(rel);
    }
    return grouped;
  }

  getGraph(): KnowledgeGraph { return this.graph; }

  getNodeCount(): number { return Object.keys(this.graph.nodes).length; }

  addGeneratedFile(relativePath: string, content: string, language: string): void {
    const filePath = path.join(this.workspaceRoot, relativePath);
    const node = this.parseFile(content, filePath, relativePath, language, Date.now());
    this.graph.nodes[relativePath] = node;
    this.rebuildEdges();
    this.saveGraph();
  }

  dispose(): void {
    this.watcher?.dispose();
    clearTimeout(this.updateTimer);
  }
}
