import {
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { ArrowRight, ClipboardPaste, FileUp, Trash2, Upload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { FILESURE_CIN, SAMPLE_BATCH_COUNT } from '@/data/sampleBatch';
import { cn } from '@/lib/utils';
import { ACCEPTED_FILE_TYPES, extractIdentifiers } from '@/utils/parseUpload';

export type InputMode = 'single' | 'batch';

export interface InputPanelHandle {
  openUpload: () => void;
  focusEditor: () => void;
  switchToBatch: () => void;
}

interface InputPanelProps {
  ref?: Ref<InputPanelHandle>;
  mode: InputMode;
  onModeChange: (mode: InputMode) => void;
  value: string;
  lineCount: number;
  identifierCount: number;
  parseMs: number | null;
  parseSource: 'main' | 'worker' | null;
  onChange: (value: string) => void;
  onLoadSample: () => void;
  onSubmit: () => void;
  onPickExample: (id: string) => void;
  children?: ReactNode;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const LINE_HEIGHT_PX = 24;
const GUTTER_PADDING_Y = 12;
const VIEWPORT_LINES = 24;

const QUICK_EXAMPLES = [
  { id: 'L17110MH1973PLC019786', note: 'Listed CIN' },
  { id: FILESURE_CIN, note: 'FileSure' },
  { id: 'AAA-1234', note: 'LLPIN' },
  { id: 'U74999ZZ2019PTC123456', note: 'Invalid ROC' },
] as const;

/**
 * Right portrait input card with Single <-> Batch mode switcher.
 * Single mode offers one clean identifier field + example chips + submit button.
 * Batch mode expands into a full multi-line editor with line gutter & CSV/TXT drop.
 */
export function InputPanel({
  ref,
  mode,
  onModeChange,
  value,
  lineCount,
  identifierCount,
  parseMs,
  parseSource,
  onChange,
  onLoadSample,
  onSubmit,
  onPickExample,
  children,
}: InputPanelProps) {
  const singleRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ kind: 'info' | 'warning'; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);

  useImperativeHandle(ref, () => ({
    openUpload: () => {
      onModeChange('batch');
      requestAnimationFrame(() => fileRef.current?.click());
    },
    focusEditor: () => {
      if (mode === 'single') singleRef.current?.focus();
      else textareaRef.current?.focus();
    },
    switchToBatch: () => {
      onModeChange('batch');
      requestAnimationFrame(() => textareaRef.current?.focus());
    },
  }));

  const handleScroll = () => {
    const next = textareaRef.current?.scrollTop ?? 0;
    setScrollTop(next);
    if (gutterRef.current) gutterRef.current.scrollTop = next;
  };

  const handleModeSwitch = (nextMode: InputMode) => {
    setNotice(null);
    onModeChange(nextMode);
    if (nextMode === 'single') {
      // Keep only the first non-empty line when switching back to single input.
      const firstLine = value
        .split(/\r\n|\r|\n/)
        .map((line) => line.trim())
        .find(Boolean);
      if (firstLine !== undefined && firstLine !== value) onChange(firstLine);
      requestAnimationFrame(() => singleRef.current?.focus());
    } else {
      requestAnimationFrame(() => textareaRef.current?.focus());
    }
  };

  const handlePasteClick = async () => {
    setNotice(null);
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setNotice({ kind: 'warning', text: 'Clipboard is empty or contains only whitespace.' });
        return;
      }
      onChange(text);
      const count = text.split(/\r\n|\r|\n/).length;
      if (count > 1 && mode === 'single') onModeChange('batch');
      setNotice({
        kind: 'info',
        text: `Pasted ${count} ${count === 1 ? 'line' : 'lines'} from clipboard.`,
      });
    } catch {
      setNotice({
        kind: 'warning',
        text: 'Clipboard access blocked — press Ctrl+V (⌘V) inside the input.',
      });
    }
  };

  const readFile = async (file: File) => {
    setNotice(null);
    if (/\.pdf$/i.test(file.name)) {
      setNotice({
        kind: 'warning',
        text: 'PDF files are not parsed directly — upload a CSV or TXT file.',
      });
      return;
    }
    if (!/\.(csv|txt)$/i.test(file.name)) {
      setNotice({
        kind: 'warning',
        text: `“${file.name}” is not supported. Upload a CSV or TXT file.`,
      });
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setNotice({
        kind: 'warning',
        text: 'That file exceeds 5 MB — split it into smaller batches.',
      });
      return;
    }
    try {
      const text = await file.text();
      const identifiers = extractIdentifiers(file.name, text);
      if (identifiers.trim() === '') {
        setNotice({ kind: 'warning', text: `No identifiers found in “${file.name}”.` });
        return;
      }
      onModeChange('batch');
      onChange(identifiers);
      const count = identifiers.trim().split(/\r\n|\r|\n/).length;
      setNotice({
        kind: 'info',
        text: `Loaded ${count} ${count === 1 ? 'identifier' : 'identifiers'} from “${file.name}”.`,
      });
    } catch {
      setNotice({ kind: 'warning', text: `Could not read “${file.name}”.` });
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    setNotice(null);
    const file = event.clipboardData.files?.[0];
    if (file) {
      event.preventDefault();
      void readFile(file);
      return;
    }
    if (mode === 'single') {
      const pasted = event.clipboardData.getData('text');
      if (/\r\n|\r|\n/.test(pasted.trim())) {
        event.preventDefault();
        onModeChange('batch');
        onChange(pasted);
        requestAnimationFrame(() => textareaRef.current?.focus());
      }
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void readFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void readFile(file);
  };

  const handleClear = () => {
    setNotice(null);
    onChange('');
    setScrollTop(0);
    if (gutterRef.current) gutterRef.current.scrollTop = 0;
    if (mode === 'single') singleRef.current?.focus();
    else textareaRef.current?.focus();
  };

  const handleSingleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (value.trim() === '') {
      singleRef.current?.focus();
      return;
    }
    onSubmit();
  };

  const displayLines = Math.max(lineCount, 1);
  const startLine = Math.max(1, Math.floor(scrollTop / LINE_HEIGHT_PX) - 2);
  const endLine = Math.min(displayLines, startLine + VIEWPORT_LINES);
  const visibleNumbers: number[] = [];
  for (let n = startLine; n <= endLine; n += 1) visibleNumbers.push(n);
  const spacerHeight = displayLines * LINE_HEIGHT_PX + GUTTER_PADDING_Y * 2;
  const gutterWidthClass =
    displayLines >= 10000
      ? 'grid-cols-[4rem_minmax(0,1fr)]'
      : 'grid-cols-[2.75rem_minmax(0,1fr)]';

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
        setDragging(false);
      }}
      onDrop={handleDrop}
      className={cn(
        'relative flex h-full flex-col overflow-hidden rounded-[10px] border border-black/14 bg-white transition-colors duration-150',
        dragging && 'border-[#9b2642] outline-2 outline-[#f7ecef]',
      )}
    >
      {/* Top mode switcher bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-black/10 px-4 py-3 sm:px-5">
        <div
          role="tablist"
          aria-label="Input mode"
          className="inline-flex rounded-full border border-black/12 bg-[#f4f4f2] p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'single'}
            onClick={() => handleModeSwitch('single')}
            className={cn(
              'cursor-pointer rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors',
              mode === 'single'
                ? 'bg-[#1e1e1e] text-white'
                : 'text-[#474643] hover:text-[#1e1e1e]',
            )}
          >
            Single
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'batch'}
            onClick={() => handleModeSwitch('batch')}
            className={cn(
              'cursor-pointer rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors',
              mode === 'batch'
                ? 'bg-[#1e1e1e] text-white'
                : 'text-[#474643] hover:text-[#1e1e1e]',
            )}
          >
            Batch input
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {mode === 'batch' && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setNotice(null);
                  onLoadSample();
                }}
                type="button"
                className="h-8 px-3 text-[12px]"
              >
                Sample ({SAMPLE_BATCH_COUNT})
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handlePasteClick()}
                type="button"
                className="h-8 px-2.5 text-[12px]"
              >
                <ClipboardPaste aria-hidden="true" className="size-3.5" />
                Paste
              </Button>
            </>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
            type="button"
            className="h-8 px-2.5 text-[12px]"
          >
            <FileUp aria-hidden="true" className="size-3.5" />
            Upload CSV
          </Button>
          {value.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClear}
              type="button"
              className="h-8 px-2.5 text-[12px]"
            >
              <Trash2 aria-hidden="true" className="size-3.5" />
              Clear
            </Button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED_FILE_TYPES}
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Upload a CSV or TXT file"
          />
        </div>
      </div>

      {/* Mode body */}
      {mode === 'single' ? (
        <form onSubmit={handleSingleSubmit} className="flex flex-1 flex-col justify-between p-5 sm:p-6">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="singleIdentifier"
                className="block text-[14px] font-semibold text-[#1e1e1e]"
              >
                Enter one CIN, LLPIN, or FCRN
              </label>
              <p className="mt-1 text-[12.5px] text-[#5f5d59]">
                Paste multiple lines anytime to switch straight to the batch editor.
              </p>
            </div>

            <input
              ref={singleRef}
              id="singleIdentifier"
              type="text"
              value={value}
              onChange={(event) => {
                if (notice?.kind === 'info') setNotice(null);
                onChange(event.target.value);
              }}
              onPaste={handlePaste}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="characters"
              placeholder="L17110MH1973PLC019786"
              className="h-12 w-full rounded-[6px] border border-black/24 bg-white px-3.5 font-mono text-[14.5px] tracking-[0.02em] text-[#1e1e1e] transition-colors outline-none placeholder:text-[#7e7b76] hover:border-[#1e1e1e] focus-visible:border-[#9b2642] focus-visible:ring-2 focus-visible:ring-[#9b2642]/18"
            />

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <Button
                type="submit"
                disabled={value.trim() === ''}
                className="h-10 px-5 text-[13.5px]"
              >
                Check identifier
                <ArrowRight aria-hidden="true" className="size-4" />
              </Button>
              <button
                type="button"
                onClick={() => handleModeSwitch('batch')}
                className="cursor-pointer rounded-full px-3 py-2 text-[12.5px] font-medium text-[#9b2642] transition-colors hover:bg-[#f7ecef]"
              >
                Switch to batch input
              </button>
            </div>
          </div>

          <div className="mt-6 border-t border-black/10 pt-4">
            <p className="text-[12px] font-medium text-[#5f5d59]">Try an example</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_EXAMPLES.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setNotice(null);
                    onPickExample(ex.id);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-black/14 bg-[#f8f8f6] px-2.5 py-1 text-[11.5px] text-[#1e1e1e] transition-colors hover:border-[#1e1e1e] hover:bg-[#ececeb]"
                >
                  <span className="font-mono font-medium">{ex.id}</span>
                  <span className="text-[#5f5d59]">{ex.note}</span>
                </button>
              ))}
            </div>
          </div>
        </form>
      ) : (
        <div className="flex flex-1 flex-col">
          <div
            className={cn(
              'relative grid flex-1 bg-white focus-within:shadow-[inset_0_0_0_2px_rgba(155,38,66,0.22)]',
              gutterWidthClass,
            )}
          >
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="h-[228px] overflow-hidden border-r border-black/10 bg-[#f4f4f2] select-none"
            >
              <div className="relative" style={{ height: spacerHeight }}>
                {visibleNumbers.map((n) => (
                  <div
                    key={n}
                    className="absolute inset-x-0 pr-2.5 text-right font-mono text-[11.5px] leading-[24px] tabular-nums text-[#5f5d59]"
                    style={{ top: GUTTER_PADDING_Y + (n - 1) * LINE_HEIGHT_PX }}
                  >
                    {n}
                  </div>
                ))}
              </div>
            </div>
            <Textarea
              ref={textareaRef}
              value={value}
              onChange={(event) => {
                if (notice?.kind === 'info') setNotice(null);
                onChange(event.target.value);
              }}
              onScroll={handleScroll}
              onPaste={handlePaste}
              rows={9}
              aria-label="CINs and LLPINs, one per line"
              placeholder={`L17110MH1973PLC019786\nAAA-1234\n${FILESURE_CIN}`}
              className="h-[228px] min-h-[180px] max-h-[380px] py-3 text-[13px] leading-[24px] text-[#1e1e1e] placeholder:text-[#7e7b76]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-black/10 bg-[#f4f4f2] px-4 py-2.5 sm:px-5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11.5px] text-[#5f5d59] tabular-nums">
              <span>
                <strong className="font-semibold text-[#1e1e1e]">
                  {lineCount.toLocaleString()}
                </strong>{' '}
                {lineCount === 1 ? 'line' : 'lines'},{' '}
                <strong className="font-semibold text-[#1e1e1e]">
                  {identifierCount.toLocaleString()}
                </strong>{' '}
                {identifierCount === 1 ? 'ID' : 'IDs'}
              </span>
              {parseMs !== null && (
                <span>
                  , {parseMs} ms{parseSource === 'worker' ? ' worker' : ''}
                </span>
              )}
            </div>
            <Button
              type="button"
              onClick={onSubmit}
              disabled={identifierCount === 0}
              className="h-9 px-4 text-[13px]"
            >
              Validate batch
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Button>
          </div>
        </div>
      )}

      {notice && (
        <p
          role="status"
          className={cn(
            'border-t border-black/10 px-4 py-2 text-[12px] sm:px-5',
            notice.kind === 'warning'
              ? 'bg-[#f9f0e3] text-[#8a4b08]'
              : 'bg-[#f7ecef] text-[#9b2642]',
          )}
        >
          {notice.text}
        </p>
      )}

      {children && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 bg-[#f8f8f6] px-4 py-2 sm:px-5">
          {children}
        </div>
      )}

      {dragging && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center bg-[#f7ecef]/92">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#e2bfc8] bg-white px-4 py-2 text-[13px] font-medium text-[#9b2642]">
            <Upload aria-hidden="true" className="size-4" />
            Drop a CSV or TXT file to load identifiers
          </span>
        </div>
      )}
    </div>
  );
}
