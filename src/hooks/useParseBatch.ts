import { useEffect, useRef, useState } from 'react';

import { parseBatch } from '@/core';
import type { BatchResult } from '@/core/types';
import type { ParseRequest, ParseResponse } from '@/workers/parser.worker';

/** Above this many lines parsing moves off the main thread. */
export const WORKER_LINE_THRESHOLD = 1_000;

export interface ParseState {
  result: BatchResult;
  ms: number;
  source: 'main' | 'worker';
}

function countLines(text: string): number {
  return text.split(/\r\n|\r|\n/).length;
}

/**
 * Parses `text`, using a Web Worker for large pastes so typing never blocks.
 * The worker is created lazily on first use and terminated on unmount.
 */
export function useParseBatch(text: string): ParseState | null {
  const [state, setState] = useState<ParseState | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const requestRef = useRef(0);

  useEffect(() => {
    if (text.trim() === '') {
      setState(null);
      return;
    }

    if (countLines(text) <= WORKER_LINE_THRESHOLD) {
      const start = performance.now();
      const result = parseBatch(text);
      setState({
        result,
        ms: Math.max(1, Math.round(performance.now() - start)),
        source: 'main',
      });
      return;
    }

    if (workerRef.current === null) {
      workerRef.current = new Worker(new URL('../workers/parser.worker.ts', import.meta.url), {
        type: 'module',
      });
    }
    const worker = workerRef.current;
    const id = requestRef.current + 1;
    requestRef.current = id;

    const onMessage = (event: MessageEvent<ParseResponse>) => {
      if (event.data.id !== id) return;
      setState({ result: event.data.result, ms: event.data.ms, source: 'worker' });
    };

    worker.addEventListener('message', onMessage);
    const request: ParseRequest = { id, text };
    worker.postMessage(request);

    return () => worker.removeEventListener('message', onMessage);
  }, [text]);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  return state;
}
