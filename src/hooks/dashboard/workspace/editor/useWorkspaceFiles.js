"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { XAPI_VERBS } from "@/lib/xapi-helpers";

const completionCache = new Map();

export function useWorkspaceFiles({
  workspaceTitle,
  sendEvent,
  fireToast,
  getAutoSaveScheduler,
  recordTypingDelta,
  flushTypingEvent,
  closeCreateModal,
  editorRef,
  monacoRef,
  aiCompletionProviderRef,
  allowCopyPaste = false,
}) {
  const [activeFile, setActiveFile] = useState("");
  const [files, setFiles] = useState({});
  const [fileOrder, setFileOrder] = useState([]);
  const tabFileNames = useMemo(() => {
    const ordered = fileOrder.filter((name) => files[name]);
    const remaining = Object.keys(files).filter((name) => !ordered.includes(name));
    return [...ordered, ...remaining];
  }, [fileOrder, files]);

  const [fileHistory, setFileHistory] = useState({});
  const [historyPointer, setHistoryPointer] = useState({});
  const [newFileName, setNewFileName] = useState("");
  const [enableAiAutocomplete] = useState(false);

  const saveToHistory = useCallback(
    (filename, content) => {
      if (!filename) return;
      if (!fileHistory[filename]) {
        fileHistory[filename] = [];
        historyPointer[filename] = -1;
      }
      if (fileHistory[filename].length === 0 || fileHistory[filename][fileHistory[filename].length - 1] !== content) {
        if (historyPointer[filename] < fileHistory[filename].length - 1) {
          fileHistory[filename] = fileHistory[filename].slice(0, historyPointer[filename] + 1);
        }
        fileHistory[filename].push(content);
        historyPointer[filename] = fileHistory[filename].length - 1;
        setFileHistory({ ...fileHistory });
        setHistoryPointer({ ...historyPointer });
      }
    },
    [fileHistory, historyPointer]
  );

  const undo = useCallback(() => {
    if (!fileHistory[activeFile] || historyPointer[activeFile] <= 0) return;
    const newPointer = historyPointer[activeFile] - 1;
    setHistoryPointer({ ...historyPointer, [activeFile]: newPointer });
    setFiles((prev) => ({ ...prev, [activeFile]: fileHistory[activeFile][newPointer] }));
    sendEvent(
      XAPI_VERBS.interacted,
      `/auth/dashboard/workspace/editor/file/${encodeURIComponent(activeFile)}`,
      `Undo di ${activeFile}`,
      "http://adlnet.gov/expapi/activities/resource"
    );
  }, [activeFile, fileHistory, historyPointer, sendEvent]);

  const redo = useCallback(() => {
    if (!fileHistory[activeFile] || historyPointer[activeFile] >= fileHistory[activeFile].length - 1) return;
    const newPointer = historyPointer[activeFile] + 1;
    setHistoryPointer({ ...historyPointer, [activeFile]: newPointer });
    setFiles((prev) => ({ ...prev, [activeFile]: fileHistory[activeFile][newPointer] }));
    sendEvent(
      XAPI_VERBS.interacted,
      `/auth/dashboard/workspace/editor/file/${encodeURIComponent(activeFile)}`,
      `Redo di ${activeFile}`,
      "http://adlnet.gov/expapi/activities/resource"
    );
  }, [activeFile, fileHistory, historyPointer, sendEvent]);

  const triggerAutoSave = useCallback(() => {
    const autoSaver = getAutoSaveScheduler?.();
    if (typeof autoSaver === "function") autoSaver();
  }, [getAutoSaveScheduler]);

  const handleEditorChange = useCallback(
    (value) => {
      if (!activeFile) return;
      saveToHistory(activeFile, files[activeFile]);
      setFileOrder((prev) => [activeFile, ...prev.filter((n) => n !== activeFile)]);
      setFiles((prev) => ({ ...prev, [activeFile]: value }));

      const prevLen = (files[activeFile] || "").length;
      const delta = Math.max(0, (value || "").length - prevLen);
      recordTypingDelta(activeFile, delta);
      triggerAutoSave();
    },
    [activeFile, files, recordTypingDelta, saveToHistory, triggerAutoSave]
  );

  const downloadCurrentFile = useCallback(() => {
    const content = files[activeFile];
    if (typeof content !== "string") return;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = activeFile;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    sendEvent(
      XAPI_VERBS.initialized,
      `/auth/dashboard/workspace/editor/download/${encodeURIComponent(activeFile)}`,
      `Download file: ${activeFile}`,
      "http://adlnet.gov/expapi/activities/document",
      {
        "https://app.example.com/xapi/ext/fileName": activeFile,
        "https://app.example.com/xapi/ext/size": content.length,
      }
    );
  }, [activeFile, files, sendEvent]);

  const downloadAllFiles = useCallback(() => {
    Object.entries(files).forEach(([filename, content], index) => {
      setTimeout(() => {
        const blob = new Blob([content], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }, index * 100);
    });
    sendEvent(
      XAPI_VERBS.initialized,
      "/auth/dashboard/workspace/editor/download/all",
      "Download semua file",
      "http://adlnet.gov/expapi/activities/document",
      {
        "https://app.example.com/xapi/ext/count": Object.keys(files).length,
      }
    );
  }, [files, sendEvent]);

  const closeFile = useCallback(
    (fileName) => {
      if (tabFileNames.length <= 1) return;
      const newFiles = { ...files };
      delete newFiles[fileName];
      setFiles(newFiles);
      const updatedOrder = fileOrder.filter((name) => name !== fileName && newFiles[name]);
      setFileOrder(updatedOrder);
      if (activeFile === fileName) {
        const nextFile = updatedOrder[0] || Object.keys(newFiles)[0] || null;
        setActiveFile(nextFile);
      }
      sendEvent(
        XAPI_VERBS.terminated,
        `/auth/dashboard/workspace/editor/file/${encodeURIComponent(fileName)}`,
        `Tutup file: ${fileName}`,
        "http://adlnet.gov/expapi/activities/resource"
      );
    },
    [activeFile, fileOrder, files, sendEvent, tabFileNames.length]
  );

  const addNewFile = useCallback(() => {
    if (!newFileName.trim()) return;
    const fileName = newFileName.endsWith(".java") ? newFileName : `${newFileName}.java`;
    const namespacedFileName = `${workspaceTitle}/${fileName}`;
    setFileOrder((prev) => [namespacedFileName, ...prev.filter((n) => n !== namespacedFileName)]);
    if (files[namespacedFileName]) {
      setActiveFile(namespacedFileName);
    } else {
      const initialContent = `// ${fileName}\npublic class ${fileName.replace(".java", "")} {\n    \n}`;
      setFiles((prev) => ({ ...prev, [namespacedFileName]: initialContent }));
      setFileHistory((prev) => ({ ...prev, [namespacedFileName]: [initialContent] }));
      setHistoryPointer((prev) => ({ ...prev, [namespacedFileName]: 0 }));
      setActiveFile(namespacedFileName);
    }
    setNewFileName("");
    closeCreateModal();
    sendEvent(
      XAPI_VERBS.completed,
      `/auth/dashboard/workspace/editor/file/${encodeURIComponent(namespacedFileName)}`,
      `File dibuat: ${namespacedFileName}`,
      "http://adlnet.gov/expapi/activities/resource"
    );
  }, [closeCreateModal, files, newFileName, sendEvent, setHistoryPointer, setFileHistory, setFileOrder, setFiles, setActiveFile, workspaceTitle]);

  const createAiCompletionProvider = useCallback(
    () => ({
      triggerCharacters: [".", "(", "=", " ", "\t", "\n"],
      provideCompletionItems: async (model, position) => {
        if (!enableAiAutocomplete) return { suggestions: [] };
        const text = model.getValueInRange({
          startLineNumber: 1,
          startColumn: 1,
          endLineNumber: position.lineNumber,
          endColumn: position.column,
        });
        const cacheKey = `${activeFile}:${position.lineNumber}:${position.column}:${text.slice(-100)}`;
        if (completionCache.has(cacheKey)) return { suggestions: completionCache.get(cacheKey) };
        try {
          const res = await fetch("/api/ai/complete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: text, position, filename: activeFile }),
          });
          if (!res.ok) throw new Error("AI completion failed");
          const data = await res.json();
          const suggestions = data.suggestions.map((s, i) => ({
            label: s,
            kind: monacoRef.current.languages.CompletionItemKind.Text,
            insertText: s,
            range: { ...position, startColumn: position.column, endColumn: position.column },
            sortText: String.fromCharCode(65 + i),
          }));
          completionCache.set(cacheKey, suggestions);
          return { suggestions };
        } catch (e) {
          console.error("AI completion error:", e);
          return { suggestions: [] };
        }
      },
    }),
    [activeFile, enableAiAutocomplete, monacoRef]
  );

  useEffect(() => {
    if (!monacoRef.current || !editorRef.current) return;
    if (enableAiAutocomplete && !aiCompletionProviderRef.current) {
      const prov = createAiCompletionProvider();
      aiCompletionProviderRef.current = monacoRef.current.languages.registerCompletionItemProvider("java", prov);
    } else if (!enableAiAutocomplete && aiCompletionProviderRef.current) {
      aiCompletionProviderRef.current.dispose();
      aiCompletionProviderRef.current = null;
    }
  }, [aiCompletionProviderRef, createAiCompletionProvider, editorRef, enableAiAutocomplete, monacoRef]);

  const handleEditorDidMount = useCallback(
    (editor, monaco) => {
      editorRef.current = editor;
      monacoRef.current = monaco;

      monaco.languages.register({ id: "java" });
      monaco.languages.registerCompletionItemProvider("java", {
        provideCompletionItems: (model, position) => {
          const word = model.getWordUntilPosition(position);
          const range = { 
            startLineNumber: position.lineNumber,
            startColumn: word.startColumn,
            endLineNumber: position.lineNumber,
            endColumn: word.endColumn,
          };
          return {
            suggestions: [
              { label: "public", kind: monaco.languages.CompletionItemKind.Keyword, insertText: "public ", range },
              { label: "class", kind: monaco.languages.CompletionItemKind.Keyword, insertText: "class ", range },
              { label: "static", kind: monaco.languages.CompletionItemKind.Keyword, insertText: "static ", range },
              { label: "void", kind: monaco.languages.CompletionItemKind.Keyword, insertText: "void ", range },
              {
                label: "main",
                kind: monaco.languages.CompletionItemKind.Method,
                insertText: 'main(String[] args) {\n\t${1:System.out.println("Hello, World!");}\n}',
                insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                range,
              },
              {
                label: "System.out.println",
                kind: monaco.languages.CompletionItemKind.Method,
                insertText: 'System.out.println(${1:"Hello, World!"});',
                insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                range,
              },
            ],
          };
        },
      });

      if (enableAiAutocomplete) {
        const prov = createAiCompletionProvider();
        aiCompletionProviderRef.current = monaco.languages.registerCompletionItemProvider("java", prov);
      }

      let domNode = null;
      let keydownDisposable = null;

      if (!allowCopyPaste) {
        keydownDisposable = editor.onKeyDown((e) => {
          const isMod = e.ctrlKey || e.metaKey;
          if (isMod && e.code === "KeyV") {
            e.preventDefault();
            e.stopPropagation();
            fireToast("Tidak boleh paste di editor.", "error");
          } else if (isMod && e.code === "KeyC") {
            e.preventDefault();
            e.stopPropagation();
          }
        });

        domNode = editor.getDomNode();
        if (domNode) {
          domNode.addEventListener(
            "paste",
            (ev) => {
              ev.preventDefault();
              ev.stopPropagation();
              fireToast("Tidak boleh paste di editor.", "error");
            },
            { capture: true }
          );
          domNode.addEventListener(
            "copy",
            (ev) => {
              ev.preventDefault();
              ev.stopPropagation();
            },
            { capture: true }
          );
        }
      }

      sendEvent(
        XAPI_VERBS.initialized,
        "/auth/dashboard/workspace/editor#monaco",
        "Editor siap",
        "http://adlnet.gov/expapi/activities/media",
        { "https://app.example.com/xapi/ext/language": "java" }
      );

      return () => {
        if (aiCompletionProviderRef.current) aiCompletionProviderRef.current.dispose();
        flushTypingEvent();
        if (keydownDisposable) keydownDisposable.dispose?.();
        if (domNode) {
          domNode.replaceWith(domNode.cloneNode(true));
        }
      };
    },
    [aiCompletionProviderRef, allowCopyPaste, createAiCompletionProvider, enableAiAutocomplete, fireToast, flushTypingEvent, monacoRef, sendEvent, editorRef]
  );

  return {
    files,
    setFiles,
    fileOrder,
    setFileOrder,
    tabFileNames,
    activeFile,
    setActiveFile,
    fileHistory,
    setFileHistory,
    historyPointer,
    setHistoryPointer,
    newFileName,
    setNewFileName,
    addNewFile,
    closeFile,
    handleEditorChange,
    handleEditorDidMount,
    undo,
    redo,
    downloadCurrentFile,
    downloadAllFiles,
  };
}

