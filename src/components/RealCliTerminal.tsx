import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, RotateCw } from 'lucide-react';
import {
  CLI_PROMPT,
  autocompleteCliCommand,
  extractCommandHistory,
} from '../synrix/storage';

interface RealCliTerminalProps {
  history: readonly string[];
  input: string;
  onInputChange: (val: string) => void;
  onSubmitCommand: () => void;
  onInterruptTerminal: () => void;
  onClearTerminal: () => void;
  glassFrame?: boolean;
}

/**
 * Настоящий классический моноширинный CLI-терминал (`user@synrix:~$ _`)
 * с панелью спецклавиш (`ESC`, `TAB`, `CTRL`, `↑`, `↓`, `←`, `→`) прямо над клавиатурой.
 */
export const RealCliTerminal: React.FC<RealCliTerminalProps> = ({
  history,
  input,
  onInputChange,
  onSubmitCommand,
  onInterruptTerminal,
  onClearTerminal,
  glassFrame = true,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const [isFocused, setIsFocused] = useState(true);
  const [ctrlActive, setCtrlActive] = useState(false);
  const [historyCursor, setHistoryCursor] = useState(-1);
  const [cursorPos, setCursorPos] = useState(input.length);

  const submittedCommands = useMemo(
    () => extractCommandHistory(history),
    [history]
  );

  useEffect(() => {
    setCursorPos((prev) => Math.min(prev, input.length));
  }, [input]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [history, input]);

  const setInputAndCursor = (nextValue: string, nextCursor = nextValue.length) => {
    onInputChange(nextValue);
    setCursorPos(nextCursor);
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  const handleEsc = () => {
    if (ctrlActive) {
      setCtrlActive(false);
      setHistoryCursor(-1);
      onInterruptTerminal();
    } else {
      setHistoryCursor(-1);
      setInputAndCursor('', 0);
    }
  };

  const handleTab = () => {
    const completed = autocompleteCliCommand(input);
    setInputAndCursor(completed, completed.length);
  };

  const handleArrowUp = () => {
    if (submittedCommands.length === 0) return;
    const nextIdx =
      historyCursor === -1
        ? submittedCommands.length - 1
        : Math.max(0, historyCursor - 1);
    setHistoryCursor(nextIdx);
    const cmd = submittedCommands[nextIdx];
    setInputAndCursor(cmd, cmd.length);
  };

  const handleArrowDown = () => {
    if (historyCursor === -1) return;
    const nextIdx = historyCursor + 1;
    if (nextIdx >= submittedCommands.length) {
      setHistoryCursor(-1);
      setInputAndCursor('', 0);
    } else {
      setHistoryCursor(nextIdx);
      const cmd = submittedCommands[nextIdx];
      setInputAndCursor(cmd, cmd.length);
    }
  };

  const handleArrowLeft = () => {
    const nextPos = Math.max(0, cursorPos - 1);
    setCursorPos(nextPos);
    requestAnimationFrame(() => {
      inputRef.current?.setSelectionRange(nextPos, nextPos);
    });
  };

  const handleArrowRight = () => {
    const nextPos = Math.min(input.length, cursorPos + 1);
    setCursorPos(nextPos);
    requestAnimationFrame(() => {
      inputRef.current?.setSelectionRange(nextPos, nextPos);
    });
  };

  const beforeCursor = input.slice(0, cursorPos);
  const afterCursor = input.slice(cursorPos);

  const specialKeys: {
    label: string;
    active?: boolean;
    ariaLabel: string;
    onClick: () => void;
  }[] = [
    { label: 'ESC', ariaLabel: 'Клавиша ESC', onClick: handleEsc },
    { label: 'TAB', ariaLabel: 'Клавиша TAB', onClick: handleTab },
    {
      label: 'CTRL',
      active: ctrlActive,
      ariaLabel: 'Клавиша CTRL',
      onClick: () => setCtrlActive((prev) => !prev),
    },
    { label: '↑', ariaLabel: 'Предыдущая команда', onClick: handleArrowUp },
    { label: '↓', ariaLabel: 'Следующая команда', onClick: handleArrowDown },
    { label: '←', ariaLabel: 'Курсор влево', onClick: handleArrowLeft },
    { label: '→', ariaLabel: 'Курсор вправо', onClick: handleArrowRight },
  ];

  return (
    <div
      data-testid="real-cli-terminal"
      onClick={() => inputRef.current?.focus()}
      className={[
        'flex flex-1 flex-col overflow-hidden font-mono text-[13px] leading-6',
        glassFrame
          ? 'synrix-glass-card rounded-[14px] border'
          : 'bg-[#050810]',
      ].join(' ')}
    >
      <div
        ref={scrollContainerRef}
        className="flex-1 cursor-text overflow-y-auto p-4 space-y-1"
      >
        {history.map((line, index) => {
          const isPromptLine = line.startsWith(CLI_PROMPT);
          return (
            <pre
              key={index}
              className={[
                'font-mono whitespace-pre-wrap break-words',
                isPromptLine ? 'text-[#E9EAF4]' : 'text-[#94A3B8]',
              ].join(' ')}
            >
              {line}
            </pre>
          );
        })}

        {/* Активная строка ввода user@synrix:~$ <текст>_ */}
        <div className="relative flex flex-wrap items-center pt-1 font-mono text-[13px]">
          <span className="mr-2 select-none font-semibold text-[#7DD3FC]">
            {CLI_PROMPT}
          </span>

          <div className="relative flex min-w-[120px] flex-1 items-center">
            <span className="whitespace-pre font-mono text-[#E9EAF4]">
              {beforeCursor}
            </span>
            <span
              aria-hidden="true"
              className="inline-block font-mono font-bold text-[#7DD3FC] animate-[cursorBlink_1.04s_steps(2,start)_infinite]"
            >
              _
            </span>
            {afterCursor && (
              <span className="whitespace-pre font-mono text-[#E9EAF4]">
                {afterCursor}
              </span>
            )}

            <input
              ref={inputRef}
              type="text"
              autoFocus
              aria-label="Командная строка терминала"
              value={input}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              onSelect={(e) => {
                const pos = e.currentTarget.selectionStart ?? input.length;
                setCursorPos(pos);
              }}
              onChange={(e) => {
                const val = e.target.value;
                if (ctrlActive && val.length > input.length) {
                  const char = val.slice(-1).toLowerCase();
                  setCtrlActive(false);
                  if (char === 'c') {
                    setHistoryCursor(-1);
                    onInterruptTerminal();
                    return;
                  }
                  if (char === 'l') {
                    onClearTerminal();
                    return;
                  }
                }
                setHistoryCursor(-1);
                onInputChange(val);
                setCursorPos(e.target.selectionStart ?? val.length);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  setHistoryCursor(-1);
                  onSubmitCommand();
                  setCursorPos(0);
                } else if (e.key === 'Tab') {
                  e.preventDefault();
                  handleTab();
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  handleArrowUp();
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  handleArrowDown();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  handleEsc();
                } else if (e.ctrlKey && e.key.toLowerCase() === 'c') {
                  e.preventDefault();
                  setCtrlActive(false);
                  setHistoryCursor(-1);
                  onInterruptTerminal();
                } else if (e.ctrlKey && e.key.toLowerCase() === 'l') {
                  e.preventDefault();
                  setCtrlActive(false);
                  onClearTerminal();
                }
              }}
              spellCheck={false}
              autoCapitalize="none"
              autoComplete="off"
              className="absolute inset-0 h-full w-full bg-transparent font-mono text-transparent caret-transparent focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Тонкая панель спецклавиш прямо над клавиатурой при активном терминале */}
      {isFocused && (
        <div
          role="toolbar"
          aria-label="Спецклавиши терминала"
          className="synrix-glass-panel flex shrink-0 items-center gap-1.5 overflow-x-auto border-t px-2.5 py-1.5"
        >
          {specialKeys.map((item) => (
            <button
              key={item.label}
              type="button"
              aria-label={item.ariaLabel}
              aria-pressed={item.active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                item.onClick();
              }}
              className={[
                'shrink-0 rounded-[6px] border px-2.5 py-1 text-[11px] font-medium transition-all',
                item.active
                  ? 'border-[#7DD3FC] bg-[#0C1139] font-bold text-[#7DD3FC]'
                  : 'synrix-blue-shimmer border-[#E9EAF4]/24 text-[#E9EAF4] hover:border-[#E9EAF4]/45',
              ].join(' ')}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface PureTerminalScreenProps {
  history: readonly string[];
  input: string;
  onInputChange: (val: string) => void;
  onSubmitCommand: () => void;
  onInterruptTerminal: () => void;
  onClearTerminal: () => void;
  onToggleOrientation: () => void;
  onExit: () => void;
}

/**
 * Режим "Pure Terminal" — 100% экрана занимает чистая консоль (как в Termux),
 * без вкладок "Ноды" и кнопок "+ Нода".
 */
export const PureTerminalScreen: React.FC<PureTerminalScreenProps> = ({
  history,
  input,
  onInputChange,
  onSubmitCommand,
  onInterruptTerminal,
  onClearTerminal,
  onToggleOrientation,
  onExit,
}) => {
  return (
    <section
      aria-label="Pure Terminal"
      className="flex flex-1 flex-col overflow-hidden bg-[#050810] font-mono animate-[fadeIn_160ms_ease-out]"
    >
      <div className="synrix-glass-panel flex shrink-0 items-center justify-between border-b px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            aria-label="Выйти из Pure Terminal"
            className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#E9EAF4]/20 bg-[#E9EAF4]/6 text-[#94A3B8] transition-colors hover:border-[#E9EAF4]/35 hover:text-[#E9EAF4]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="text-xs font-medium tracking-[0.08em] text-[#E9EAF4]">
            SYNRIX · PURE TERMINAL
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleOrientation}
          aria-label="Повернуть экран"
          title="Повернуть экран"
          className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#E9EAF4]/22 bg-[#E9EAF4]/6 text-[#94A3B8] transition-colors hover:border-[#E9EAF4]/40 hover:text-[#E9EAF4]"
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <RealCliTerminal
        history={history}
        input={input}
        onInputChange={onInputChange}
        onSubmitCommand={onSubmitCommand}
        onInterruptTerminal={onInterruptTerminal}
        onClearTerminal={onClearTerminal}
        glassFrame={false}
      />
    </section>
  );
};
