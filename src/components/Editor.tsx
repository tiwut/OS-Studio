import { Editor as MonacoEditor } from '@monaco-editor/react';

interface EditorProps {
  content: string;
  language: string;
  onChange: (value: string | undefined) => void;
}

const languageMap: Record<string, string> = {
  js: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  py: 'python',
  c: 'c',
  cpp: 'cpp',
  h: 'cpp',
  hpp: 'cpp',
  rs: 'rust',
  java: 'java',
  sh: 'shell',
  asm: 'asm',
  s: 'asm',
  md: 'markdown',
  html: 'html',
  css: 'css',
  json: 'json'
};

export function Editor({ content, language, onChange }: EditorProps) {
  return (
    <MonacoEditor
      height="100%"
      language={languageMap[language] || 'plaintext'}
      theme="vs-dark"
      value={content}
      onChange={onChange}
      options={{
        fontSize: 14,
        minimap: { enabled: true },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        padding: { top: 10 }
      }}
    />
  );
}
