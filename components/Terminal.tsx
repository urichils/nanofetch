'use client';

import React, { useState, useRef, useEffect } from "react";
import { COMMANDS } from '@/data/commands';
import { Prompt } from "./Prompt";
import WaterReflectionText from "./WaterReflectionText";

interface LogEntry {
  command?: string;
  output: string[];
}

export default function Terminal() {
  const [input, setInput] = useState('');

  const [history, setHistory] = useState<LogEntry[]>([
    {
      command: 'neofetch',
      output: COMMANDS.neofetch.execute(),
    },
  ]);

  const [commandHistory, setCommandHistory] = useState<string[]>(['neofetch']);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const runCommand = (cmdText: string) => {
    const trimmed = cmdText.trim().toLowerCase();
    if (!trimmed) return;

    setCommandHistory((prev) => [...prev, trimmed]);
    setHistoryIndex(-1);

    if (trimmed === 'clear') {
      setHistory([]);
      setInput('');
      return;
    }

    let outputLines: string[];

    if (COMMANDS[trimmed]) {
      outputLines = COMMANDS[trimmed].execute();
    } else {
      outputLines = [
        `Command not found: "${trimmed}"`,
        "Type 'help' to view available commands."
      ];
    }

    setHistory((prev) => [...prev, { command: cmdText, output: outputLines }]);
    setInput('');
  };

  useEffect(() => {
    const onRunCommand = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (!customEvent.detail) return;
      runCommand(customEvent.detail);
    };

    window.addEventListener("portfolio:run-command", onRunCommand);
    return () => window.removeEventListener("portfolio:run-command", onRunCommand);
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    runCommand(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length === 0) return;

      const nextIndex = historyIndex + 1;
      if (nextIndex < commandHistory.length) {
        setHistoryIndex(nextIndex);
        setInput(commandHistory[commandHistory.length - 1 - nextIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const nextIndex = historyIndex - 1;
        setHistoryIndex(nextIndex);
        setInput(commandHistory[commandHistory.length - 1 - nextIndex]);
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setInput('');
      }
    }
  };

  return (
    <WaterReflectionText className="w-full h-full">
      <div
        onClick={() => inputRef.current?.focus()}
        className="w-full h-full bg-[#000000] border border-[#1f2335] rounded-none p-4 sm:p-6 overflow-y-auto font-mono text-sm text-[#c0caf5] cursor-text"
      >
        <div className="space-y-3">
          {history.map((entry, idx) => (
            <div key={idx} className="space-y-1">
              {entry.command && (
                <div className="flex items-center gap-2 text-[#c0caf5]">
                  <Prompt />
                  <span className="text-[#7dcfff]">{entry.command}</span>
                </div>
              )}
              <div className="text-[#a9b1d6] pl-4 space-y-0.5">
                {entry.output.map((line, i) => (
                  <p key={i} className="whitespace-pre-wrap leading-relaxed">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          ))}

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 pt-1"
          >
            <Prompt />
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 bg-transparent border-none outline-none text-[#c0caf5] caret-[#7dcfff]"
              autoFocus
              spellCheck={false}
              autoComplete="off"
            />
          </form>
          <div ref={bottomRef} />
        </div>
      </div>
    </WaterReflectionText>
  );
}