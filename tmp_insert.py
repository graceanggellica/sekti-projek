from pathlib import Path
path = Path(r"f:\\project\\brin\\lms-app\\src\\app\\auth\\dashboard\\workspace\\page.jsx")
text = path.read_text()
insert_pos = text.index("\n\n  return (")
functions_block = """
  const handleOpenSaveModal = () => {
    setSaveError("");
    const fallbackTitle = lastCreatedFileName || activeFile || DEFAULT_WORKSPACE_TITLE;
    setWorkspaceTitle((prev) => {
      if (!prev || prev === DEFAULT_WORKSPACE_TITLE) {
        return fallbackTitle;
      }
      return prev;
    });
    openSaveModal();
  };

  const handleCloseSaveModal = () => {
    setSaveError("");
    closeSaveModal();
  };

  const handleSaveWorkspace = async () => {
    setSaveError("");
    setIsSavingWorkspace(true);
    const orderedForSave = [activeFile, ...tabFileNames.filter((name) => name !== activeFile)];

    try {
      const payload = {
        title: workspaceTitle,
        type: workspaceType,
        visibility: workspaceVisibility,
        codeContent: JSON.stringify({ files, activeFile, order: orderedForSave }),
      };

      const endpoint = workspaceId ? `/api/workspaces/${workspaceId}` : "/api/workspaces";
      const method = workspaceId ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error or "Gagal menyimpan workspace");
      }

      saved = data.get('workspace')
"""
