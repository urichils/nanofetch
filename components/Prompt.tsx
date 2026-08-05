import React from 'react';

interface PromptProps {
  path?: string;
  branch?: string;
}

export const Prompt: React.FC<PromptProps> = ({ 
  path = "~/portfolio", 
  branch = "main*" 
}) => {
  return (
    <div className="inline-flex items-center space-x-0 font-mono text-xs sm:text-sm select-none mr-3">
      {/* User / Host Segment */}
      <span className="bg-[#cba6f7] text-[#11111b] px-2 py-0.5 rounded-l font-bold">
        guest
      </span>
      
      <span className="bg-[#89b4fa] text-[#11111b] px-2 py-0.5 font-semibold">
        {path}
      </span>
      
      <span className="bg-[#a6e3a1] text-[#11111b] px-2 py-0.5 rounded-r font-semibold">
        {branch}
      </span>
      
      <span className="text-[#cba6f7] font-bold ml-2 text-base leading-none">
        ❯
      </span>
    </div>
  );
};