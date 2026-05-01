import * as http from 'http';
import * as https from 'https';

export interface OllamaModel {
  name: string;
  modified_at: string;
  size: number;
  digest: string;
  details: {
    format: string;
    family: string;
    families: string[] | null;
    parameter_size: string;
    quantization_level: string;
  };
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GenerateOptions {
  model: string;
  messages: ChatMessage[];
  stream?: boolean;
  temperature?: number;
  top_p?: number;
  num_ctx?: number;
}

export interface StreamToken {
  model: string;
  message: { role: string; content: string };
  done: boolean;
  done_reason?: string;
}

export type TokenCallback = (token: string, done: boolean) => void;

interface ParsedUrl {
  hostname: string;
  port: number;
  isHttps: boolean;
}

export class OllamaService {
  private parsed: ParsedUrl;
  private logger: (msg: string) => void;

  constructor(baseUrl = 'http://localhost:11434', logger?: (msg: string) => void) {
    this.logger = logger ?? (() => { /* no-op */ });
    this.parsed = this.parseUrl(baseUrl);
    this.logger(`Ready — ${this.parsed.hostname}:${this.parsed.port}`);
  }

  /**
   * Parse URL and replace 'localhost' with '127.0.0.1'.
   * VS Code extension host is Node.js on Windows where localhost → ::1 (IPv6) first;
   * Ollama only binds IPv4. Using 127.0.0.1 matches what works in plain Node.js.
   */
  private parseUrl(url: string): ParsedUrl {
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

  updateBaseUrl(url: string): void {
    this.parsed = this.parseUrl(url);
    this.logger(`URL updated → ${this.parsed.hostname}:${this.parsed.port}`);
  }

  async isRunning(): Promise<boolean> {
    try { await this.listModels(); return true; } catch { return false; }
  }

  async listModels(): Promise<OllamaModel[]> {
    this.logger(`GET /api/tags → ${this.parsed.hostname}:${this.parsed.port}`);
    const raw = await this.request('GET', '/api/tags');
    let parsed: { models?: OllamaModel[] };
    try {
      parsed = JSON.parse(raw) as { models?: OllamaModel[] };
    } catch {
      throw new Error(`Unexpected response from Ollama: ${raw.substring(0, 120)}`);
    }
    const models = parsed.models ?? [];
    this.logger(`Found ${models.length} model(s): ${models.map(m => m.name).join(', ')}`);
    return models;
  }

  async chat(options: GenerateOptions, onToken?: TokenCallback): Promise<string> {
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
    const data = JSON.parse(raw) as StreamToken;
    return data.message?.content ?? '';
  }

  async pullModel(modelName: string, onProgress?: (status: string) => void): Promise<void> {
    const body = JSON.stringify({ name: modelName, stream: true });
    await this.streamRequest('/api/pull', body, (chunk) => onProgress?.(chunk));
  }

  // ─── Core HTTP helpers ────────────────────────────────────────────────────

  private request(method: string, path: string, body?: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const transport = this.parsed.isHttps ? https : http;
      const opts: http.RequestOptions = {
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
        res.on('data', (chunk: string) => { data += chunk; });
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 400) {
            reject(new Error(`HTTP ${res.statusCode} — ${data.substring(0, 200)}`));
          } else {
            resolve(data);
          }
        });
        res.on('error', reject);
      });

      req.setTimeout(15_000, () => {
        req.destroy(new Error(`Ollama timed out (15 s) on ${method} ${path}`));
      });
      req.on('error', (err) => {
        reject(new Error(`${this.parsed.hostname}:${this.parsed.port}${path} → ${err.message}`));
      });

      if (body) req.write(body);
      req.end();
    });
  }

  private streamRequest(path: string, body: string, onToken: TokenCallback): Promise<string> {
    return new Promise((resolve, reject) => {
      const transport = this.parsed.isHttps ? https : http;
      const opts: http.RequestOptions = {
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

        res.on('data', (chunk: string) => {
          lineBuf += chunk;
          const lines = lineBuf.split('\n');
          lineBuf = lines.pop() ?? '';

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const tok = JSON.parse(line) as StreamToken;
              const text = tok.message?.content ?? '';
              if (text) { fullContent += text; onToken(text, false); }
              if (tok.done) { onToken('', true); }
            } catch { /* partial line */ }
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
