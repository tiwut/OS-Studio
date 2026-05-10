import { useEffect, useRef } from 'react';
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { io, Socket } from 'socket.io-client';
import 'xterm/css/xterm.css';

export function Terminal() {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!terminalRef.current) return;

    const term = new XTerm({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: '"JetBrains Mono", monospace',
      theme: {
        background: '#000000',
        foreground: '#ffffff',
      }
    });
    
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    xtermRef.current = term;
    
    const socket = io();
    socketRef.current = socket;

    socket.on('terminal:output', (data: string) => {
      term.write(data);
    });

    term.onData((data) => {
      socket.emit('terminal:input', data);
    });

    const handleResize = () => {
      try {
        if (terminalRef.current && terminalRef.current.clientWidth > 0 && terminalRef.current.clientHeight > 0) {
           const proposed = fitAddon.proposeDimensions();
           if (proposed) {
             fitAddon.fit();
           }
        }
      } catch (e) {
      }
    };
    
    setTimeout(handleResize, 50);
    window.addEventListener('resize', handleResize);
    
    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    if (terminalRef.current) {
      resizeObserver.observe(terminalRef.current);
    }

    const handleExecute = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      socket.emit('terminal:input', customEvent.detail + '\r\n');
    };
    window.addEventListener('terminal:execute', handleExecute);

    return () => {
      term.dispose();
      socket.disconnect();
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      window.removeEventListener('terminal:execute', handleExecute);
    };
  }, []);

  return (
    <div className="flex flex-col h-full w-full bg-black overflow-hidden relative">
      <div className="px-4 py-2 flex items-center justify-between border-b border-slate-800 bg-black shrink-0">
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Terminal — bash</span>
        <span className="text-[10px] text-emerald-400 font-bold">CONNECTED</span>
      </div>
      <div ref={terminalRef} className="flex-1 p-2 overflow-hidden" />
    </div>
  );
}
