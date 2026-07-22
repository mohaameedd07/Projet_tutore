import Editor from "@monaco-editor/react";

// Éditeur de code Python basé sur Monaco (VS Code-like).
export default function ScriptEditor({ value, onChange, height = "420px" }) {
  return (
    <div className="border border-gray-700 rounded overflow-hidden">
      <Editor
        height={height}
        defaultLanguage="python"
        theme="vs-dark"
        value={value}
        onChange={(v) => onChange(v ?? "")}
        options={{
          fontSize: 13,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
        }}
      />
    </div>
  );
}
