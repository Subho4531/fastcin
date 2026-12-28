/// <reference lib="webworker" />
/**
 * Parses large pastes off the main thread. The worker imports the exact same
 * `core/` entry point the UI and server use — no fallback copy of validation.
 */
import { parseBatch } from '@/core';
import type { BatchResult } from '@/core/types';

export interface ParseRequest {
  id: number;
  text: string;
}

export interface ParseResponse {
  id: number;
  result: BatchResult;
  ms: number;
}

const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.addEventListener('message', (event: MessageEvent<ParseRequest>) => {
  const { id, text } = event.data;
  const start = performance.now();
  const result = parseBatch(text);
  const ms = Math.max(1, Math.round(performance.now() - start));
  const response: ParseResponse = { id, result, ms };
  scope.postMessage(response);
});
