import { useState } from 'react';
import { FileNode } from '../App';
import { ChevronRight, ChevronDown, File, Folder, FolderOpen } from 'lucide-react';
import { clsx } from 'clsx';

interface FileExplorerProps {
  files: FileNode[];
  onSelect: (path: string) => void;
  activePath: string | null;
}

export function FileExplorer({ files, onSelect, activePath }: FileExplorerProps) {
  return (
    <div className="flex-1 overflow-auto py-2 select-none">
      {files.map((node) => (
        <TreeNode key={node.path} node={node} onSelect={onSelect} activePath={activePath} depth={0} />
      ))}
    </div>
  );
}

interface TreeNodeProps {
  node: FileNode;
  onSelect: (path: string) => void;
  activePath: string | null;
  depth: number;
}

function TreeNode({ node, onSelect, activePath, depth }: any) {
  const [isOpen, setIsOpen] = useState(false);
  const isDirectory = node.type === 'directory';
  const isActive = activePath === node.path;

  const handleClick = () => {
    if (isDirectory) {
      setIsOpen(!isOpen);
    } else {
      onSelect(node.path);
    }
  };

  return (
    <div>
      <div 
        className={clsx(
          "flex items-center gap-2 py-1 cursor-pointer font-medium text-sm transition-colors",
          isActive 
            ? "text-sky-400 bg-slate-900/50 border-r-2 border-sky-400"
            : isDirectory 
              ? "text-slate-400 hover:text-slate-300" 
              : "text-slate-300 hover:text-white"
        )}
        style={{ paddingLeft: `${depth * 16 + 16}px` }}
        onClick={handleClick}
      >
        {isDirectory ? (
          <>
            <Folder size={16} className={clsx(isOpen ? "text-sky-400" : "text-slate-400")} />
          </>
        ) : (
          <>
            <File size={16} className="text-slate-500" />
          </>
        )}
        <span className="truncate">{node.name}{isDirectory ? '/' : ''}</span>
      </div>
      
      {isDirectory && isOpen && node.children && (
        <div className="space-y-0.5 mt-0.5">
          {node.children.map((child: any) => (
            <TreeNode key={child.path} node={child} onSelect={onSelect} activePath={activePath} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
