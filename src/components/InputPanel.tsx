import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { ArrowRight, ClipboardPaste, FileUp, Plus, Trash2, Upload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { ParseResult, ValidityStatus } from '@/core/types';
import { FILESURE_CIN } from '@/data/sampleBatch';
import { cn } from '@/lib/utils';
import { ACCEPTED_FILE_TYPES, extractIdentifiers } from '@/utils/parseUpload';

export interface InputPanelHandle {
  openUpload: () => void;
  focusEditor: () => void;
}

interface InputPanelProps {
  ref?: Ref<InputPanelHandle>;
  value: string;
  results: ParseResult[];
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
const PADDING_Y = 14;
const MAX_VISIBLE_LINES = 8;
const MAX_FIELD_HEIGHT = MAX_VISIBLE_LINES * LINE_HEIGHT_PX + PADDING_Y * 2;
const VISIBLE_WINDOW = Math.ceil(MAX_FIELD_HEIGHT / LINE_HEIGHT_PX) + 4;

const QUICK_EXAMPLES = [
  { id: 'L17110MH1973PLC019786', note: 'Listed CIN' },
  { id: FILESURE_CIN, note: 'FileSure CIN' },
  { id: 'AAA-1234', note: 'LLPIN' },
  { id: 'U74999ZZ2019PTC123456', note: 'Invalid ROC code' },
] as const;

const STATUS_CHIP: Record<ValidityStatus, { label: string; pill: string }> = {
  'Valid Format': {
    label: 'Valid format',
    pill: 'border-valid-border bg-valid-soft text-valid',
  },
  'Valid with Warning': {
    label: 'Warning',
    pill: 'border-warning-border bg-warning-soft text-warning',
  },
  Invalid: {
    label: 'Invalid',
    pill: 'border-invalid-border bg-invalid-soft text-invalid',
  },
};

function ToolChip({
  onClick,
  children,
  icon,
}: {
  onClick: () => void;
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-9 cursor-pointer touch-manipulation items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium text-copy transition-[background-color,color,transform] duration-150 ease-out hover:bg-black/6 hover:text-ink active:scale-[0.97]"
    >
      {icon}
      {children}
    </button>
  );
}

/**
 * Right portrait sheet with one auto-expanding identifier field.
 * It starts as a single line; the moment the first identifier is present the
 * sheet opens a ghost "add another" slot below it, reveals a line-number gutter
 * once there are multiple lines, and grows up to eight visible lines before
 * scrolling. Multi-line pastes, CSV/TXT uploads, and drag-drop land in the same
 * field, so Single and Batch are never separate modes.
 */
export function InputPanel({
  ref,
  value,
  results,
  identifierCount,
  parseMs,
  parseSource,
  onChange,
  onLoadSample,
  onSubmit,
  onPickExample,
  children,
}: InputPanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ kind: 'info' | 'warning'; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);

  const lines = useMemo(() => value.split(/\r\n|\r|\n/), [value]);
  const lineCount = lines.length;
  const isMulti = lineCount > 1;
  const hasValue = value.trim().length > 0;
  const expanded = hasValue;
  const textareaHeight = Math.min(lineCount, MAX_VISIBLE_LINES) * LINE_HEIGHT_PX + PADDING_Y * 2;

  // Wait for a few characters before judging the single identifier, so the chip
  // doesn't flash "Invalid" on the very first keystroke.
  const chip =
    lineCount === 1 && value.trim().length >= 6 && results[0]
      ? STATUS_CHIP[results[0].status]
      : null;

  useImperativeHandle(ref, () => ({
    openUpload: () => fileRef.current?.click(),
    focusEditor: () => textareaRef.current?.focus(),
  }));

  // Keep the gutter pinned to the editor when content shrinks and clamps scroll.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    if (gutterRef.current) gutterRef.current.scrollTop = el.scrollTop;
    if (el.scrollTop !== scrollTop) setScrollTop(el.scrollTop);
  }, [value, scrollTop]);

  const handleScroll = () => {
    const next = textareaRef.current?.scrollTop ?? 0;
    setScrollTop(next);
    if (gutterRef.current) gutterRef.current.scrollTop = next;
  };

  const focusEnd = () => {
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const end = el.value.length;
      el.setSelectionRange(end, end);
      el.scrollTop = el.scrollHeight;
    });
  };

  /** Reveal the next line below: appends a break unless the last line is already empty. */
  const addLine = () => {
    setNotice(null);
    const needsBreak = value.length > 0 && !value.endsWith('\n');
    if (needsBreak) onChange(`${value}\n`);
    focusEnd();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;

    if (event.metaKey || event.ctrlKey) {
      event.preventDefault();
      if (hasValue) onSubmit();
      return;
    }

    if (!isMulti) {
      // Single identifier: Enter opens the next line. The button still submits,
      // and Ctrl/Cmd + Enter submits from the keyboard.
      event.preventDefault();
      addLine();
      return;
    }

    // Multi-line: Enter adds a line natively, but ignore repeats on an empty last line.
    const el = event.currentTarget;
    const atEnd = el.selectionStart === value.length && el.selectionEnd === value.length;
    if (atEnd && value.endsWith('\n')) event.preventDefault();
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!hasValue) {
      textareaRef.current?.focus();
      return;
    }
    onSubmit();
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
      focusEnd();
      const count = text.trim().split(/\r\n|\r|\n/).length;
      setNotice({
        kind: 'info',
        text: `Pasted ${count} ${count === 1 ? 'line' : 'lines'} from clipboard.`,
      });
    } catch {
      setNotice({
        kind: 'warning',
        text: 'Clipboard access blocked — press Ctrl+V (⌘V) inside the field.',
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
      onChange(identifiers);
      focusEnd();
      const count = identifiers.trim().split(/\r\n|\r|\n/).length;
      setNotice({
        kind: 'info',
        text: `Loaded ${count} ${count === 1 ? 'identifier' : 'identifiers'} from “${file.name}”.`,
      });
    } catch {
      setNotice({ kind: 'warning', text: `Could not read “${file.name}”.` });
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    setNotice(null);
    const file = event.clipboardData.files?.[0];
    if (file) {
      event.preventDefault();
      void readFile(file);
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
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const startLine = Math.max(1, Math.floor(scrollTop / LINE_HEIGHT_PX) - 1);
  const endLine = Math.min(lineCount, startLine + VISIBLE_WINDOW);
  const visibleNumbers: number[] = [];
  for (let n = startLine; n <= endLine; n += 1) visibleNumbers.push(n);
  const gutterSpacerHeight = lineCount * LINE_HEIGHT_PX + PADDING_Y * 2;
  const lineMode = lineCount >= 10000 ? 'wide' : isMulti ? 'multi' : 'single';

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
      className={cn('sheet flex h-full w-full flex-col overflow-hidden', dragging && 'is-dragging')}
    >
      {/* Slim toolbar: live counts on the left, quick actions on the right */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-black/8 px-3 py-2 sm:px-5 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-1.5 px-1.5 font-mono text-[11.5px] tracking-[0.01em] text-copy tabular-nums">
          {hasValue ? (
            <>
              <span>
                <strong className="font-semibold text-ink">{lineCount.toLocaleString()}</strong>{' '}
                {lineCount === 1 ? 'line' : 'lines'}
              </span>
              <span aria-hidden="true" className="text-[#a09d97]">
                ·
              </span>
              <span>
                <strong className="font-semibold text-ink">
                  {identifierCount.toLocaleString()}
                </strong>{' '}
                {identifierCount === 1 ? 'ID' : 'IDs'}
              </span>
              {parseMs !== null && (
                <>
                  <span aria-hidden="true" className="text-[#a09d97]">
                    ·
                  </span>
                  <span>
                    {parseMs} ms{parseSource === 'worker' ? ' worker' : ''}
                  </span>
                </>
              )}
            </>
          ) : (
            <span className="truncate font-sans text-[12.5px] font-medium tracking-[-0.005em] text-copy">
              Type, paste, or drop a CSV
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-0.5">
          <ToolChip
            onClick={() => void handlePasteClick()}
            icon={<ClipboardPaste aria-hidden="true" className="size-3.5" />}
          >
            Paste
          </ToolChip>
          <ToolChip
            onClick={() => fileRef.current?.click()}
            icon={<FileUp aria-hidden="true" className="size-3.5" />}
          >
            Upload CSV
          </ToolChip>
          {value.length > 0 && (
            <ToolChip onClick={handleClear} icon={<Trash2 aria-hidden="true" className="size-3.5" />}>
              Clear
            </ToolChip>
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

      <form
        onSubmit={handleSubmit}
        className="flex flex-1 flex-col justify-between gap-6 p-4 min-[480px]:p-5 sm:gap-8 sm:p-7"
      >
        <div className="space-y-4 sm:space-y-5">
          <div>
            <label
              htmlFor="identifierList"
              className="block text-[15px] font-semibold tracking-[-0.015em] text-ink"
            >
              Enter a CIN, LLPIN, or FCRN
            </label>
            <p id="identifierList-help" className="mt-1 text-[13px] leading-relaxed text-copy">
              Type or paste one per line — the field opens up for another as you go.
            </p>
          </div>

          {/* Unified auto-expanding identifier field */}
          <div
            data-expanded={expanded}
            data-lines={lineMode}
            className={cn('id-field', chip && 'has-status')}
          >
            <div className="id-field__editor">
              <div ref={gutterRef} aria-hidden="true" className="id-gutter">
                <div className="id-gutter__track" style={{ height: gutterSpacerHeight }}>
                  {visibleNumbers.map((n) => (
                    <div
                      key={n}
                      className="absolute inset-x-0 pr-2 text-right font-mono text-[10.5px] leading-[24px] text-[#6f6c67] tabular-nums sm:pr-2.5"
                      style={{ top: PADDING_Y + (n - 1) * LINE_HEIGHT_PX }}
                    >
                      {n}
                    </div>
                  ))}
                </div>
              </div>
              <textarea
                ref={textareaRef}
                id="identifierList"
                value={value}
                onChange={(event) => {
                  if (notice?.kind === 'info') setNotice(null);
                  onChange(event.target.value);
                }}
                onScroll={handleScroll}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                rows={1}
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="characters"
                wrap="off"
                aria-describedby="identifierList-help"
                placeholder="L17110MH1973PLC019786"
                className="id-textarea"
                style={{ height: textareaHeight }}
              />
            </div>

            {chip && (
              <span className="id-status">
                <span key={chip.label} className={cn('id-status__pill', chip.pill)}>
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                  <span className="hidden sm:inline">{chip.label}</span>
                  <span className="sr-only sm:hidden">{chip.label}</span>
                </span>
              </span>
            )}

            <div className="id-ghost" aria-hidden={!expanded}>
              <div className="id-ghost__inner">
                <span aria-hidden="true" className="id-ghost__gutter" />
                <button
                  type="button"
                  onClick={addLine}
                  tabIndex={expanded ? 0 : -1}
                  title="Add another line (Enter)"
                  className="id-ghost__btn"
                >
                  <span aria-hidden="true" className="id-ghost__plus">
                    <Plus className="size-3" strokeWidth={2.4} />
                  </span>
                  <span className="min-w-0 truncate">Add another identifier</span>
                  <kbd className="id-ghost__kbd">Enter</kbd>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
            <Button
              type="submit"
              size="lg"
              disabled={identifierCount === 0}
              className="h-12 px-6 text-[14px]"
            >
              {identifierCount > 1 ? 'Validate batch' : 'Check identifier'}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
            <button
              type="button"
              onClick={() => {
                setNotice(null);
                onLoadSample();
              }}
              className="inline-flex min-h-[44px] cursor-pointer touch-manipulation items-center rounded-full px-3 text-[13px] font-medium text-crimson transition-colors duration-150 ease-out hover:bg-crimson-soft hover:text-crimson-deep"
            >
              Load sample batch
            </button>
          </div>
        </div>

        <div className="border-t border-black/8 pt-4">
          <p className="m-0 text-[12.5px] font-medium text-copy">Try an example</p>
          <div className="mt-2.5 grid grid-cols-1 gap-2 min-[520px]:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {QUICK_EXAMPLES.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => {
                  setNotice(null);
                  onPickExample(ex.id);
                }}
                className="group flex min-h-[46px] cursor-pointer touch-manipulation items-center justify-between gap-2 rounded-[12px] border border-black/10 bg-white/55 px-3 py-2 text-left transition-[border-color,background-color,transform] duration-150 ease-out hover:border-black/24 hover:bg-white active:scale-[0.985]"
              >
                <span className="min-w-0">
                  <span className="block font-mono text-[12.5px] font-medium tracking-[0.01em] text-ink">
                    {ex.id}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-none text-copy">
                    {ex.note}
                  </span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-[#8a8782] transition-[transform,color] duration-200 ease-out group-hover:translate-x-0.5 group-hover:text-ink"
                />
              </button>
            ))}
          </div>
        </div>
      </form>

      {notice && (
        <p
          role="status"
          className={cn(
            'm-0 flex items-start gap-2 border-t px-4 py-2.5 text-[12.5px] leading-snug sm:px-5',
            notice.kind === 'warning'
              ? 'border-warning-border/60 bg-warning-soft text-warning'
              : 'border-crimson-border/60 bg-crimson-soft text-crimson-deep',
          )}
        >
          {notice.text}
        </p>
      )}

      {children && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/8 bg-white/35 px-4 py-2.5 sm:px-5">
          {children}
        </div>
      )}

      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-[21px] bg-[rgba(251,248,246,0.86)] p-4 backdrop-blur-md">
          <span className="flex max-w-full items-center gap-2 rounded-full border border-crimson-border bg-white px-4 py-2.5 text-center text-[13px] font-medium text-crimson-deep shadow-[0_8px_20px_-10px_rgba(60,20,30,0.35)]">
            <Upload aria-hidden="true" className="size-4 shrink-0" />
            Drop a CSV or TXT file
          </span>
        </div>
      )}
    </div>
  );
}
