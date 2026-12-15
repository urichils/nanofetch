'use client';

import React, { useState, useRef, useEffect } from "react";
import { COMMANDS } from '@/data/commands';
import { Prompt } from "./Prompt";
import WaterReflectionText from "./WaterReflectionText";
import ParallaxLayer from "./ParallaxLayer";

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

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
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
  <ParallaxLayer>
    <WaterReflectionText>
    
    <div onClick={() => inputRef.current?.focus()} className="terminal-box">
      
      <div className="terminal-bar">
        <div className="flex items-center space-x-2">
          <div className="terminal-dot bg-[#f38ba8]" />
          <div className="terminal-dot bg-[#f9e2af]" />
          <div className="terminal-dot bg-[#a6e3a1]" />
        

        </div>
        
        <span className="text-xs text-[#a6adc8] ml-2">guest@portfolio:~</span>
      </div>
      <div className="terminal-quick-bar">
        <span className="text-zinc-500 py-1">Quick Run:</span>
        {Object.keys(COMMANDS).map((cmdKey) => (
          <button
            key={cmdKey}
            onClick={(e) => {
              e.stopPropagation();
              runCommand(cmdKey);
            }}
            className="terminal-btn"
          >
            {cmdKey}
          </button>
        ))}
      </div>

      <div className="terminal-screen">
        {history.map((entry, idx) => (
          <div key={idx} className="space-y-1">
            {entry.command && (
              <div className="flex items-center text-[#cdd6f4]">
                <Prompt />
                <span className="text-[#74c7ec]">{entry.command}</span>
              </div>
            )}
            <div className="text-[#bac2de] pl-4 space-y-0.5">
              {entry.output.map((line, i) => (
                <p key={i} className="whitespace-pre-wrap leading-relaxed">
                  {line}
                </p>
              ))}
            </div>
          </div>
        ))}
        
        <form onSubmit={handleSubmit} className="terminal-input-line flex items-center">
          <Prompt />
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="terminal-input flex-1 bg-transparent border-none outline-none text-[#cdd6f4]"
            autoFocus
            spellCheck={false}
            autoComplete="off"
          />
          
        </form>
        <div ref={bottomRef} />
        
      </div>
    </div>
    </WaterReflectionText></ParallaxLayer>
  );
}