/**
 * Single entry point for parsing. Shared unchanged by the UI (inside a Web
 * Worker), the Vitest suite, and the ElysiaJS server.
 */
import type { BatchResult } from './types';

// TODO(task 2, specs/02-core-engine): implement normalizer -> classifier ->
// cin/llpin parsers -> semantic validator and aggregate the batch summary.
// The parser + normalizer suites are intentionally red until then.
export function parseBatch(_rawText: string): BatchResult {
  throw new Error('parseBatch not implemented yet — task 2 (specs/02-core-engine)');
}

export * from './types';
