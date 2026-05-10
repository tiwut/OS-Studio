import { useState, useEffect, useRef, useCallback } from 'react';
import { FileExplorer } from './components/FileExplorer';
import { Editor } from './components/Editor';
import { Terminal } from './components/Terminal';
import { TitleBar } from './components/TitleBar';
import { SettingsModal } from './components/SettingsModal';
import { CommandPalette } from './components/CommandPalette';
import axios from 'axios';
import { Upload } from 'lucide-react';

import { WorkspaceSetup } from './components/WorkspaceSetup';

export type FileNode = {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
};

export default function App() {
  const [files, setFiles] = useState<FileNode[]>([]);
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCmdPaletteOpen, setIsCmdPaletteOpen] = useState(false);
  const [isModified, setIsModified] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{current: number, total: number} | null>(null);
  const [workspaceReady, setWorkspaceReady] = useState(false);

  const [sidebarWidth, setSidebarWidth] = useState(240);
  const [terminalHeight, setTerminalHeight] = useState(250);
  const [isDraggingSidebar, setIsDraggingSidebar] = useState(false);
  const [isDraggingTerminal, setIsDraggingTerminal] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDraggingSidebar) {
        setSidebarWidth(Math.max(100, Math.min(e.clientX, window.innerWidth - 200)));
      } else if (isDraggingTerminal) {
        const newHeight = window.innerHeight - e.clientY - 24;
        setTerminalHeight(Math.max(50, Math.min(newHeight, window.innerHeight - 150)));
      }
    };
    const handleMouseUp = () => {
      setIsDraggingSidebar(false);
      setIsDraggingTerminal(false);
    };

    if (isDraggingSidebar || isDraggingTerminal) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = isDraggingSidebar ? 'col-resize' : 'row-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.body.style.cursor = 'default';
      document.body.style.userSelect = 'auto';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingSidebar, isDraggingTerminal]);

  useEffect(() => {
    axios.get('/api/workspace').then(res => {
      if (res.data.workspace) {
        setWorkspaceReady(true);
        fetchFiles();
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setIsCmdPaletteOpen(true);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const fetchFiles = async () => {
    try {
      const res = await axios.get('/api/files');
      setFiles(res.data);
    } catch (err) {
      console.error('Failed to fetch files', err);
    }
  };

  const handleFolderUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const filesToUpload = Array.from(fileList).filter(f => 
      !f.webkitRelativePath.includes('.git/') && 
      !f.webkitRelativePath.includes('node_modules/')
    );

    setUploadProgress({ current: 0, total: filesToUpload.length });

    for (let i = 0; i < filesToUpload.length; i++) {
      const file = filesToUpload[i];
      try {
        const base64Content = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve((reader.result as string).split(',')[1]);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        });

        await axios.post('/api/file', { 
           path: file.webkitRelativePath, 
           content: base64Content,
           encoding: 'base64'
        });
      } catch (err) {
        console.error('Failed to upload', file.webkitRelativePath, err);
      }
      setUploadProgress({ current: i + 1, total: filesToUpload.length });
    }
    setUploadProgress(null);
    fetchFiles();
  };

  const handleFileSelect = async (path: string) => {
    if (path === activeFile) return;
    try {
      const res = await axios.get(`/api/file?path=${path}`);
      setActiveFile(path);
      setFileContent(res.data.content);
      setIsModified(false);
    } catch (err) {
      console.error('Failed to load file', err);
    }
  };

  const handleSave = async () => {
    if (!activeFile) return;
    try {
      await axios.post('/api/file', { path: activeFile, content: fileContent });
      setIsModified(false);
    } catch (err) {
      console.error('Failed to save file', err);
    }
  };

  const handleWorkspaceSet = (path: string) => {
    setWorkspaceReady(true);
    fetchFiles();
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('terminal:execute', { detail: `cd "${path}" && clear` }));
    }, 500);
  };

  if (!workspaceReady) {
    return <WorkspaceSetup onWorkspaceSet={handleWorkspaceSet} />;
  }

  return (
    <div className="h-screen w-screen bg-slate-950 text-slate-300 flex flex-col font-sans overflow-hidden">
      <TitleBar 
        activeFile={activeFile} 
        onSave={handleSave} 
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenCommandPalette={() => setIsCmdPaletteOpen(true)}
        isModified={isModified}
      />
      
      <main className="flex-1 flex overflow-hidden">
        <aside 
          style={{ width: sidebarWidth }} 
          className="shrink-0 border-r border-slate-800 bg-slate-950 flex flex-col relative z-10"
        >
          {uploadProgress && (
            <div className="absolute top-0 left-0 right-0 h-1 bg-slate-800 z-50">
              <div 
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
              />
            </div>
          )}
          <div className="p-4 pb-0 flex justify-between items-center mb-4 mt-1">
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 truncate">Explorer</h2>
            <div className="flex gap-3 text-slate-500 shrink-0">
               <label className="cursor-pointer hover:text-white" title="Open Local Folder">
                 <Upload size={14} />
                 {/* @ts-ignore - webkitdirectory is non-standard but supported in all modern browsers */}
                 <input type="file" webkitdirectory="" directory="" multiple className="hidden" onChange={handleFolderUpload} />
               </label>
               <button onClick={fetchFiles} className="hover:text-white" title="Refresh">↻</button>
            </div>
          </div>
          <FileExplorer files={files} onSelect={handleFileSelect} activePath={activeFile} />
        </aside>
        
        <div 
          className="w-1 cursor-col-resize hover:bg-sky-500 bg-slate-800 transition-colors z-20"
          onMouseDown={() => setIsDraggingSidebar(true)}
        />
        
        <section className="flex-1 flex flex-col bg-slate-900 overflow-hidden min-w-0">
          <div className="flex-1 relative bg-slate-900 overflow-hidden">
            {activeFile ? (
              <Editor 
                content={fileContent} 
                language={activeFile.split('.').pop() || 'text'} 
                onChange={(val) => {
                  setFileContent(val || '');
                  setIsModified(true);
                }}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-600 select-none font-bold">
                <span className="text-3xl text-slate-700 mb-2 font-black tracking-widest truncate">OS-STUDIO</span>
                <span className="text-sm">Select a file to start editing</span>
                <span className="text-xs text-slate-500 mt-4 font-normal tracking-wide">Press Ctrl+Shift+P for Command Palette</span>
              </div>
            )}
          </div>
          
          <div 
            className="h-1 cursor-row-resize hover:bg-sky-500 bg-slate-800 transition-colors z-20 shrink-0"
            onMouseDown={() => setIsDraggingTerminal(true)}
          />

          <div style={{ height: terminalHeight }} className="shrink-0 bg-black flex flex-col overflow-hidden relative">
             <Terminal />
          </div>
        </section>
      </main>
      
      {isSettingsOpen && <SettingsModal onClose={() => setIsSettingsOpen(false)} />}
      {isCmdPaletteOpen && <CommandPalette onClose={() => setIsCmdPaletteOpen(false)} />}
      
      <footer className="h-6 shrink-0 bg-sky-600 text-white flex items-center px-4 justify-between text-[10px] font-bold uppercase tracking-wider select-none z-50">
        <div className="flex gap-4">
          <span>● Ready</span>
          <span>UTF-8</span>
        </div>
        <div className="flex gap-4">
          <span>Linux x64 (Native)</span>
          <span className="bg-sky-500 px-2 h-full flex items-center">OS-STUDIO v1.0.4</span>
        </div>
      </footer>
    </div>
  );
}
