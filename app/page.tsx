"use client";

import { useState } from "react";
import TmuxNavbar from "@/components/TmuxNavbar";
import Terminal from "@/components/Terminal";
import WaterCursor from "@/components/WaterCursor";
import CursorParticles from "@/components/CursorParticles";
import ParallaxLayer from "@/components/ParallaxLayer";

export default function Home() {
  const [activeCommand, setActiveCommand] = useState("neofetch");

  const handleSelectCommand = (command: string) => {
    setActiveCommand(command);
    window.dispatchEvent(
      new CustomEvent("portfolio:run-command", { detail: command })
    );
  };

  return (
    <main className="relative h-screen w-screen bg-[#000000] text-[#c0caf5] p-2 sm:p-5 flex flex-col justify-between items-center gap-2.5 overflow-hidden">
      <WaterCursor />
      <CursorParticles />

      {/* Top tmux navbar: lightest parallax so navigation stays crisp and easy to click */}
      <ParallaxLayer
        strength={5}
        damping={0.05}
        invert
        className="w-full max-w-5xl z-20"
      >
        <TmuxNavbar
          activeCommand={activeCommand}
          onSelectCommand={handleSelectCommand}
        />
      </ParallaxLayer>

      {/* Main terminal pane: slightly deeper parallax for calm depth separation */}
      <ParallaxLayer
        strength={12}
        damping={0.04}
        invert
        className="w-full max-w-5xl flex-1 min-h-0 flex justify-center items-center z-10"
      >
        <div className="w-full h-full bg-[#000000] border border-[#1f2335] rounded-none overflow-hidden">
          <Terminal />
        </div>
      </ParallaxLayer>

      {/* Subtle bottom tmux pane bar */}
      <ParallaxLayer
        strength={4}
        damping={0.05}
        invert
        className="w-full max-w-5xl z-20"
      >
        <div className="w-full bg-[#000000] border border-[#1f2335] rounded-none px-2.5 py-1 font-mono text-[11px] text-[#565f89] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[#73daca]">●</span>
            <span>pane 0.0</span>
            <span className="text-[#292e42]">│</span>
            <span>tokyo-night / black</span>
          </div>
          <span className="text-[#7dcfff]">active: {activeCommand}</span>
        </div>
      </ParallaxLayer>
    </main>
  );
}