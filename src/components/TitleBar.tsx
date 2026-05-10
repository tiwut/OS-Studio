import { Play, Save, Settings, Terminal as TerminalIcon, Hammer, ChevronDown, GitBranch, Share2, Command } from 'lucide-react';
import { clsx } from 'clsx';
import { useState } from 'react';

interface TitleBarProps {
  activeFile: string | null;
  onSave: () => void;
  onOpenSettings: () => void;
  onOpenCommandPalette: () => void;
  isModified: boolean;
}

export function TitleBar({ activeFile, onSave, onOpenSettings, onOpenCommandPalette, isModified }: TitleBarProps) {
  const [showPlayMenu, setShowPlayMenu] = useState(false);

  const executeCompile = () => {
    window.dispatchEvent(new CustomEvent('terminal:execute', { detail: 'bash ./build.sh' }));
  };
  const executePlayISO = () => {
    window.dispatchEvent(new CustomEvent('terminal:execute', { detail: 'qemu-system-x86_64 -cdrom myos.iso &' }));
    setShowPlayMenu(false);
  };
  const executePlayBin = () => {
    window.dispatchEvent(new CustomEvent('terminal:execute', { detail: 'qemu-system-x86_64 -kernel myos.bin &' }));
    setShowPlayMenu(false);
  };

  return (
    <header className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900 select-none">
      <div className="flex items-center gap-8">
        <h1 className="text-3xl font-black tracking-tighter text-white">OS-STUDIO</h1>
        <nav className="flex gap-6 text-sm font-bold uppercase tracking-widest text-slate-500">
          <span className="text-sky-400 border-b-2 border-sky-400 h-full py-1">Editor</span>
          <span className="hover:text-white cursor-pointer py-1" onClick={onOpenCommandPalette}>Tools & Cmds</span>
          <span className="hover:text-white cursor-pointer py-1">Memory</span>
          <span className="hover:text-white cursor-pointer py-1" onClick={onOpenSettings}>Settings</span>
        </nav>
      </div>

      <div className="flex items-center gap-4">
        {isModified && (
          <button onClick={onSave} className="text-sky-400 font-bold text-xs uppercase flex items-center gap-1 hover:text-sky-300">
            <Save size={14} /> SAVE
          </button>
        )}
        <button 
          onClick={onOpenCommandPalette} 
          className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-slate-200 px-3 py-1.5 border border-slate-700 rounded mr-2"
          title="Command Palette (Ctrl+Shift+P)"
        >
          <Command size={14} /> TOOLKIT
        </button>
        <div className="flex items-center gap-2 text-xs font-bold text-slate-400 px-2 border-r border-slate-700 h-full">
          <GitBranch size={14} />
          <span className="text-emerald-400 mr-2">main</span>
        </div>
        <div className="flex bg-slate-800 rounded-md p-1 items-stretch">
          <button 
            onClick={executeCompile}
            className="flex items-center gap-2 px-4 py-1.5 bg-emerald-500 text-slate-950 font-black rounded text-sm hover:bg-emerald-400 h-full leading-none"
          >
            <Hammer size={16} />
            COMPILE
          </button>
          <div className="w-px bg-slate-700 mx-1"></div>
          <div className="relative">
            <button 
              onClick={() => setShowPlayMenu(!showPlayMenu)}
              className="flex items-center gap-2 px-4 py-1.5 bg-sky-500 text-slate-950 font-black rounded text-sm hover:bg-sky-400 h-full leading-none"
            >
              PLAY
              <ChevronDown size={14} />
            </button>
            {showPlayMenu && (
              <div className="absolute top-full right-0 mt-2 w-56 bg-slate-800 border border-slate-700 rounded-lg shadow-2xl z-50 text-slate-200 p-2 font-bold flex flex-col gap-1">
                <button onClick={executePlayISO} className="px-2 py-2 hover:bg-slate-700 rounded text-left flex items-center gap-2 text-sm z-50 overflow-visible relative">
                  <Share2 size={14} /> Launch ISO (QEMU)
                </button>
                <button onClick={executePlayBin} className="px-2 py-2 hover:bg-slate-700 rounded text-left flex items-center gap-2 text-sm z-50">
                  <Play size={14} /> Launch Binary (QEMU)
                </button>
                <div className="border-t border-slate-700 my-1"></div>
                <button 
                  onClick={() => {
                    setShowPlayMenu(false);
                    onOpenSettings();
                  }}
                  className="px-2 py-2 hover:bg-slate-700 rounded text-left flex items-center gap-2 text-sky-400 text-sm"
                >
                  <Settings size={14} /> VM Config...
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

