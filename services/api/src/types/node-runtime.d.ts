/**
 * Déclarations minimales des API natives Node 22 utilisées par @lovandup/api.
 * Permet une compilation TypeScript stricte autonome sans dépendance externe.
 */
declare const process: {
  env: Record<string, string | undefined>;
  version: string;
  uptime(): number;
  memoryUsage(): { rss: number; heapTotal: number; heapUsed: number };
  on(event: string, listener: (...args: unknown[]) => void): void;
  exit(code?: number): never;
};

declare class Buffer extends Uint8Array {
  static from(input: string | Uint8Array | ArrayBuffer, encoding?: string): Buffer;
  static concat(list: Uint8Array[]): Buffer;
  toString(encoding?: string): string;
}

declare module 'node:http' {
  export interface IncomingMessage {
    method?: string;
    url?: string;
    headers: Record<string, string | string[] | undefined>;
    on(event: string, listener: (...args: unknown[]) => void): this;
  }
  export interface ServerResponse {
    statusCode: number;
    setHeader(name: string, value: string | number | readonly string[]): void;
    writeHead(statusCode: number, headers?: Record<string, string | number>): this;
    write(chunk: string | Uint8Array): boolean;
    end(chunk?: string | Uint8Array): this;
    on(event: string, listener: (...args: unknown[]) => void): this;
    writableEnded?: boolean;
  }
  export interface Server {
    listen(port: number, host?: string, cb?: () => void): this;
    close(cb?: () => void): this;
    address(): { port: number; address: string } | string | null;
  }
  export function createServer(listener: (req: IncomingMessage, res: ServerResponse) => void): Server;
}

declare module 'node:crypto' {
  export function createHash(algorithm: string): {
    update(data: string | Uint8Array): { digest(encoding?: string): Buffer | string };
  };
  export function createHmac(algorithm: string, key: string | Uint8Array): {
    update(data: string | Uint8Array): { digest(encoding?: string): Buffer | string };
  };
  export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean;
  export function randomBytes(size: number): Buffer;
  export function randomInt(min: number, max: number): number;
}

declare module 'node:zlib' {
  export function gzipSync(buf: string | Uint8Array, options?: { level?: number }): Buffer;
}

declare module 'node:sqlite' {
  export interface StatementSync {
    run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
    get(...params: unknown[]): Record<string, unknown> | undefined;
    all(...params: unknown[]): Record<string, unknown>[];
  }
  export class DatabaseSync {
    constructor(location: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
    close(): void;
  }
}

declare module 'node:fs' {
  export function mkdirSync(path: string, opts?: { recursive?: boolean }): void;
  export function readFileSync(path: string, encoding: string): string;
  export function existsSync(path: string): boolean;
  export function statSync(path: string): { size: number };
}

declare module 'node:path' {
  export function dirname(p: string): string;
  export function resolve(...paths: string[]): string;
  export function join(...paths: string[]): string;
}

declare module 'node:url' {
  export function fileURLToPath(url: string): string;
}
