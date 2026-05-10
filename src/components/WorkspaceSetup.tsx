import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Folder, ArrowLeft, ArrowRight, Home, CheckCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface WorkspaceSetupProps {
  onWorkspaceSet: (path: string) => void;
}

export function WorkspaceSetup({ onWorkspaceSet }: WorkspaceSetupProps) {
  const [currentPath, setCurrentPath] = useState('');
  const [folders, setFolders] = useState<{name: string, path: string}[]>([]);
  const [parentPath, setParentPath] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMSG, setErrorMSG] = useState('');
  const [manualInput, setManualInput] = useState('');

  const loadPath = async (targetPath: string = '') => {
    setLoading(true);
    setErrorMSG('');
    try {
      const res = await axios.get(`/api/fs/explore?path=${encodeURIComponent(targetPath)}`);
      setCurrentPath(res.data.current);
      setParentPath(res.data.parent);
      setFolders(res.data.folders);
      setManualInput(res.data.current);
    } catch (error: any) {
      setErrorMSG('Failed to read directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPath('');
  }, []);

  const handleSetWorkspace = async () => {
    try {
      await axios.post('/api/workspace', { path: manualInput });
      onWorkspaceSet(manualInput);
    } catch (error: any) {
      setErrorMSG(error.response?.data?.error || 'Invalid directory');
    }
  };

  return (
    <div className="fixed inset-0 z-[300] bg-slate-950 flex flex-col items-center justify-center p-8 text-slate-200">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl w-full bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col h-[70vh]"
      >
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
          <div>
            <h1 className="text-2xl font-black tracking-tight flex items-center gap-2 text-white">
               OS-STUDIO SETUP
            </h1>
            <p className="text-slate-400 text-sm mt-1">Select your operating system project folder to begin.</p>
          </div>
        </div>

        <div className="p-4 border-b border-slate-800 bg-slate-950 flex items-center gap-3">
          <button 
             onClick={() => parentPath && loadPath(parentPath)}
             disabled={!parentPath}
             className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed rounded"
          >
             <ArrowLeft size={16} />
          </button>
          
          <input 
            type="text" 
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadPath(manualInput)}
            className="flex-1 bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-sm outline-none focus:border-sky-500 font-mono"
            placeholder="/path/to/project"
          />
          <button 
             onClick={() => loadPath(manualInput)}
             className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-sm font-bold rounded"
          >
             GO
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 bg-slate-950/50">
          {loading ? (
             <div className="h-full flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-sky-500"></div>
             </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {folders.map(folder => (
                <div 
                  key={folder.path}
                  onDoubleClick={() => loadPath(folder.path)}
                  className="flex items-center gap-3 p-3 hover:bg-slate-800 rounded-lg cursor-pointer group select-none border border-transparent hover:border-slate-700 transition-colors"
                >
                  <Folder size={20} className="text-sky-500 group-hover:text-sky-400" />
                  <span className="truncate text-sm font-medium">{folder.name}</span>
                </div>
              ))}
              {folders.length === 0 && (
                <div className="col-span-full p-8 text-center text-slate-500 text-sm">
                  No subdirectories found.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-900 flex items-center justify-between">
          <div className="text-red-400 text-sm font-semibold">
            {errorMSG}
          </div>
          <button 
            onClick={handleSetWorkspace}
            className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded text-sm tracking-wider flex items-center gap-2 transition-colors"
          >
            <CheckCircle size={16} /> OPEN PROJECT
          </button>
        </div>
      </motion.div>
    </div>
  );
}
