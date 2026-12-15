"use client";

import { useEffect, useState } from "react";
import WaterReflectionText from "./WaterReflectionText";

export interface TmuxNavItem {
  index: number;
  label: string;
  command: string;
}

const DEFAULT_WINDOWS: TmuxNavItem[] = [
  { index: 0, label: "neofetch", command: "neofetch" },
  { index: 1, label: "about", command: "about" },
  { index: 2, label: "skills", command: "skills" },
  { index: 3, label: "projects", command: "projects" },
  { index: 4, label: "contact", command: "contact" },
  { index: 5, label: "help", command: "help" },
];

interface TmuxNavbarProps {
  activeCommand?: string;
  onSelectCommand?: (command: string) => void;
  sessionName?: string;
  hostLabel?: string;
  windows?: TmuxNavItem[];
}

export default function TmuxNavbar({
  activeCommand = "neofetch",
  onSelectCommand,
  sessionName = "portfolio",
  hostLabel = "guest@portfolio",
  windows = DEFAULT_WINDOWS,
}: TmuxNavbarProps) {
  const [clockLabel, setClockLabel] = useState<string>("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockLabel(
        now.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 15000);
    return () => clearInterval(timer);
  }, []);

  return (
    <WaterReflectionText>
    <header
      aria-label="tmux window bar"
      className="w-full max-w-5xl bg-black border border-[#1f2335] rounded-none font-mono text-xs sm:text-[13px] text-[#a9b1d6] select-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5">
        {/* Left: tmux session badge + window list */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          <span className="bg-[#7aa2f7] text-[#000000] font-semibold px-2 py-0.5 rounded-none">
            [{sessionName}]
          </span>

          <nav aria-label="Terminal sections" className="flex flex-wrap items-center">
            {windows.map((win) => {
              const isActive = activeCommand === win.command;
              return (
                <button
                  key={win.command}
                  type="button"
                  onClick={() => onSelectCommand?.(win.command)}
                  className={`px-2 py-0.5 rounded-none border transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#1a1b26] text-[#7dcfff] border-[#7dcfff]"
                      : "bg-transparent text-[#a9b1d6] border-transparent hover:text-[#c0caf5] hover:border-[#292e42]"
                  }`}
                >
                  <span className="text-[#565f89] mr-1">{win.index}:</span>
                  <span>{win.label}</span>
                  {isActive && <span className="text-[#73daca] ml-1">*</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: tmux status pill / metadata */}
        <div className="flex items-center gap-2 text-[#565f89] text-[11px] sm:text-xs ml-auto">
          <span className="hidden sm:inline text-[#73daca]">{hostLabel}</span>
          <span className="hidden sm:inline text-[#292e42]">│</span>
          <span className="text-[#bb9af7]">tmux</span>
          {clockLabel && (
            <>
              <span className="text-[#292e42]">│</span>
              <span className="text-[#a9b1d6] tabular-nums">{clockLabel}</span>
            </>
          )}
        </div>
      </div>
    </header>
    </WaterReflectionText>
  );
}