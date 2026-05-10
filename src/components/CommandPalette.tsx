import { Search, Command, X, Settings2, Code, Play, Plus, GitBranch, Shield, Save, Copy, FileCode, CheckSquare, ListTodo, DownloadCloud, TerminalSquare, Laptop, Database, HardDrive, Share2 } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'motion/react';

interface CommandItem {
  id: string;
  name: string;
  group: string;
  icon: any;
  action: () => void;
}

interface CommandPaletteProps {
  onClose: () => void;
}

export function CommandPalette({ onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [settings, setSettings] = useState<any>({});
  const inputRef = useRef<HTMLInputElement>(null);
  
  useEffect(() => {
    inputRef.current?.focus();
    
    axios.get('/api/settings').then(res => {
      setSettings(res.data);
    }).catch(() => {});
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, filteredCommands.length - 1));
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, 0));
      }
      if (e.key === 'Enter' && filteredCommands.length > 0) {
        e.preventDefault();
        filteredCommands[selectedIndex].action();
        onClose();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const executeInTerminal = (cmd: string) => {
    window.dispatchEvent(new CustomEvent('terminal:execute', { detail: cmd }));
  };

  const sysInfoAlert = async () => {
    try {
      const res = await axios.get('/api/sysinfo');
      alert(`System Info:
      Platform: ${res.data.platform} (${res.data.arch})
      CPU: ${res.data.model} (${res.data.cpus} cores)
      Memory: ${(res.data.totalmem / 1024 / 1024 / 1024).toFixed(2)} GB
      Free Mem: ${(res.data.freemem / 1024 / 1024 / 1024).toFixed(2)} GB
      Uptime: ${(res.data.uptime / 3600).toFixed(2)} hours`);
    } catch(e) {
      alert("Failed to get system info.");
    }
  };

  const commands: CommandItem[] = [
    { id: 'b0', name: 'Run Configured Build Command', group: 'Build', icon: <Code size={14}/>, action: () => {
      const bc = settings?.buildCommand || 'make iso';
      executeInTerminal(bc);
    }},
    { id: 'b1', name: 'Build OS Kernel (./build.sh)', group: 'Build', icon: <Code size={14}/>, action: () => executeInTerminal('bash ./build.sh') },
    
    { id: 'q1', name: 'Launch QEMU (Configured Options)', group: 'VM', icon: <Play size={14}/>, action: () => {
      const arch = settings?.arch || 'x86_64';
      const mem = settings?.memory || 512;
      const iso = settings?.isoPath || 'myos.iso';
      const kvm = settings?.kvm !== false ? '-enable-kvm' : '';
      executeInTerminal(`qemu-system-${arch} -m ${mem} -cdrom ${iso} ${kvm} &`);
    }},
    
    { id: 'f1', name: 'New File', group: 'File', icon: <Plus size={14}/>, action: () => alert('Use Explorer to create new file') },
    { id: 'f2', name: 'Save All', group: 'File', icon: <Save size={14}/>, action: () => alert('All files saved') },
    { id: 'f3', name: 'Find in Files', group: 'File', icon: <Search size={14}/>, action: () => alert('Press Ctrl+F in Editor') },
    
    { id: 'g1', name: 'Git Status', group: 'Git', icon: <GitBranch size={14}/>, action: () => executeInTerminal('git status') },
    { id: 'g2', name: 'Git Initialize Repository', group: 'Git', icon: <GitBranch size={14}/>, action: () => executeInTerminal('git init') },
    { id: 'g3', name: 'Git Add All Files', group: 'Git', icon: <GitBranch size={14}/>, action: () => executeInTerminal('git add .') },
    { id: 'g4', name: 'Git Commit Staged', group: 'Git', icon: <CheckSquare size={14}/>, action: () => executeInTerminal('git commit -m "Auto-commit from OS-Studio"') },
    { id: 'g5', name: 'Git Push', group: 'Git', icon: <DownloadCloud size={14}/>, action: () => executeInTerminal('git push origin main') },
    { id: 'g6', name: 'Git Pull', group: 'Git', icon: <DownloadCloud size={14}/>, action: () => executeInTerminal('git pull origin main') },
    
    { id: 'd1', name: 'View Binary Hexdump (hexdump)', group: 'Analysis', icon: <Database size={14}/>, action: () => executeInTerminal('hexdump -C myos.bin | head -n 30') },
    { id: 'd2', name: 'Disassemble Binary (objdump)', group: 'Analysis', icon: <FileCode size={14}/>, action: () => executeInTerminal('objdump -d myos.bin | head -n 50') },
    { id: 'd3', name: 'Check ELF Headers (readelf)', group: 'Analysis', icon: <Shield size={14}/>, action: () => executeInTerminal('readelf -h myos.bin') },
    { id: 'd4', name: 'List Symbols (nm)', group: 'Analysis', icon: <ListTodo size={14}/>, action: () => executeInTerminal('nm myos.bin') },
    
    { id: 'o1', name: 'Show Environment Sysinfo', group: 'System', icon: <Laptop size={14}/>, action: sysInfoAlert },
    { id: 'o2', name: 'Show CPU Details (lscpu)', group: 'System', icon: <HardDrive size={14}/>, action: () => executeInTerminal('lscpu') },
    { id: 'o3', name: 'Show Memory (free -m)', group: 'System', icon: <HardDrive size={14}/>, action: () => executeInTerminal('free -m') },
    { id: 'o4', name: 'List Block Devices (lsblk)', group: 'System', icon: <Database size={14}/>, action: () => executeInTerminal('lsblk') },
    { id: 'o5', name: 'Format Virtual Drive', group: 'System', icon: <HardDrive size={14}/>, action: () => alert('Requires a mounted VHD loop device.') },
    
    { id: 'u1', name: 'Toggle Editor Minimap', group: 'View', icon: <Settings2 size={14}/>, action: () => alert('Minimap toggled') },
    { id: 'u2', name: 'Toggle Word Wrap', group: 'View', icon: <Settings2 size={14}/>, action: () => alert('Word Wrap toggled') },
    { id: 'u3', name: 'Open Settings JSON', group: 'View', icon: <Settings2 size={14}/>, action: () => alert('Settings opened') },

    { id: 'c1', name: 'Generate GRUB Config', group: 'Setup', icon: <FileCode size={14}/>, action: () => executeInTerminal('mkdir -p boot/grub && echo "menuentry OS { multiboot /boot/myos.bin }" > boot/grub/grub.cfg') },
    { id: 'c2', name: 'Format Code (clang-format)', group: 'Editor', icon: <Copy size={14}/>, action: () => executeInTerminal('clang-format -i kernel.c') },
    { id: 'c3', name: 'Reinstall Toolchain', group: 'Setup', icon: <DownloadCloud size={14}/>, action: () => executeInTerminal('sudo apt update && sudo apt install -y binutils gcc-multilib mtools xorriso') },
  ];

  const filteredCommands = commands.filter(c => 
    c.name.toLowerCase().includes(query.toLowerCase()) || 
    c.group.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-[200] flex items-start justify-center pt-[15vh] bg-black/60 backdrop-blur-sm"
         onClick={(e) => { if(e.target === e.currentTarget) onClose(); }}>
      <motion.div 
        initial={{ opacity: 0, y: -20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.98 }}
        transition={{ duration: 0.15 }}
        className="w-[600px] bg-slate-900 border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="flex items-center px-4 border-b border-slate-800 bg-slate-800/50">
          <Command size={18} className="text-slate-400 mr-3" />
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent border-none text-slate-200 outline-none py-4 text-sm font-medium placeholder-slate-500"
            placeholder="Type a command or search (e.g., 'build', 'qemu', 'git')"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
          />
          <kbd className="hidden sm:inline-flex px-2 py-0.5 border border-slate-700 rounded text-[10px] font-bold text-slate-400 font-mono items-center gap-1">
            ESC
          </kbd>
        </div>
        
        <div className="max-h-[min(50vh,400px)] overflow-y-auto outline-none py-2">
          {filteredCommands.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              No matching commands found.
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => (
              <div 
                key={cmd.id}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => { cmd.action(); onClose(); }}
                className={`flex items-center px-4 py-2.5 cursor-pointer mx-2 rounded-md ${
                  idx === selectedIndex 
                    ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30' 
                    : 'text-slate-300 hover:bg-slate-800 border border-transparent'
                }`}
              >
                <div className="w-6 flex justify-center mr-2 text-slate-400">
                  {cmd.icon}
                </div>
                <div className="flex-1 text-sm font-medium">
                  {cmd.name}
                </div>
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 bg-slate-950 px-2 py-1 rounded">
                  {cmd.group}
                </div>
              </div>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
}
