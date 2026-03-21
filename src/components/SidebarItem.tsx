import React from 'react';
import { cn } from '../utils/cn';

interface SidebarItemProps {
  icon: any;
  label: string;
  active: boolean;
  onClick: () => void;
}

export const SidebarItem = ({ 
  icon, 
  label, 
  active, 
  onClick 
}: SidebarItemProps) => (
  <button
    onClick={onClick}
    className={cn(
      "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 w-full text-left cursor-pointer",
      active 
        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
        : "text-zinc-400 hover:bg-white/5 hover:text-white"
    )}
  >
    {icon}
    <span className="font-medium">{label}</span>
  </button>
);
