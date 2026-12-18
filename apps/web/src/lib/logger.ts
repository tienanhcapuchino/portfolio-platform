/**
 * The log of the web (SD6, NFR7.4): one JSON object per line on the console, and Warning and up
 * also to Seq, sent in the background. Only fields of an allow list are kept, so nothing that
 * identifies a visitor (an address, a cookie, a signature, a secret, the query string with
 * `utm_*`, a body) can reach a log by accident.
 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export const ALLOWED_FIELDS = [
  'route',
  'status',
  'durationMs',
  'apiDurationMs',
  'outcome',
  'cache',
  'tagCount',
  'pathCount',
  'attempt',
  'errorType',
  // The read of the branding (U11, D-O3): why the defaults are in use, the wait, and how many warnings were left out.
  'reason',
  'timeoutMs',
  'suppressedCount',
  // The CSP report route (U6): a directive, the origin that was blocked and the path of the page; nothing else of a report.
  'directive',
  'blocked',
  'page',
] as const;

export type LogFields = Partial<Record<(typeof ALLOWED_FIELDS)[number], string | number | boolean>>;

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const SEQ_LEVEL: Record<LogLevel, string> = {
  debug: 'Debug',
  info: 'Information',
  warn: 'Warning',
  error: 'Error',
};
const SEQ_TIMEOUT_MS = 5000;

export interface LogEntry {
  readonly ts: string;
  readonly level: LogLevel;
  readonly service: 'web';
  readonly msg: string;
  readonly traceId?: string;
  readonly [field: string]: string | number | boolean | undefined;
}

export interface LoggerOptions {
  readonly write?: (line: string) => void;
  readonly seqUrl?: string;
  readonly seqApiKey?: string;
  readonly fetchImpl?: typeof fetch;
  readonly now?: () => Date;
  readonly minimumLevel?: LogLevel;
}

export interface Logger {
  log(level: LogLevel, msg: string, fields?: Record<string, unknown>, traceId?: string): void;
}

/** Keeps only the fields of the allow list, and only values that are plain text, numbers or booleans. */
export function pickAllowed(fields: Record<string, unknown> | undefined): LogFields {
  const kept: Record<string, string | number | boolean> = {};
  if (!fields) {
    return kept;
  }
  for (const name of ALLOWED_FIELDS) {
    const value = fields[name];
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      kept[name] = value;
    }
  }
  return kept;
}

/** A trace id from a W3C `traceparent` header, when it is well formed. */
export function traceIdOf(traceparent: string | null | undefined): string | undefined {
  const match = /^00-([0-9a-f]{32})-[0-9a-f]{16}-[0-9a-f]{2}$/.exec(traceparent ?? '');
  return match?.[1];
}

export function createLogger(options: LoggerOptions = {}): Logger {
  const write = options.write ?? ((line: string) => process.stdout.write(`${line}\n`));
  const now = options.now ?? (() => new Date());
  const minimum = LEVEL_ORDER[options.minimumLevel ?? 'info'];
  const send = options.fetchImpl ?? fetch;

  return {
    log(level, msg, fields, traceId) {
      if (LEVEL_ORDER[level] < minimum) {
        return;
      }
      const ts = now().toISOString();
      const context = { ...(traceId ? { traceId } : {}), ...pickAllowed(fields) };
      const entry: LogEntry = { ts, level, service: 'web', msg, ...context };
      write(JSON.stringify(entry));

      if (options.seqUrl && LEVEL_ORDER[level] >= LEVEL_ORDER.warn) {
        void send(`${options.seqUrl.replace(/\/+$/, '')}/api/events/raw?clef`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/vnd.serilog.clef',
            ...(options.seqApiKey ? { 'X-Seq-ApiKey': options.seqApiKey } : {}),
          },
          body: JSON.stringify({
            '@t': ts,
            '@l': SEQ_LEVEL[level],
            '@mt': msg,
            service: 'web',
            ...context,
          }),
          signal: AbortSignal.timeout(SEQ_TIMEOUT_MS),
          cache: 'no-store',
        }).catch(() => undefined); // Seq being down must not touch a page.
      }
    },
  };
}

let shared: Logger | undefined;

/** The logger of the process, configured from SEQ_URL and SEQ_API_KEY. */
export function logger(): Logger {
  shared ??= createLogger({
    seqUrl: process.env.SEQ_URL || undefined,
    seqApiKey: process.env.SEQ_API_KEY || undefined,
    minimumLevel: process.env.LOG_LEVEL === 'debug' ? 'debug' : 'info',
  });
  return shared;
}

/** For tests: forget the logger of the process. */
export function resetLogger(): void {
  shared = undefined;
}
