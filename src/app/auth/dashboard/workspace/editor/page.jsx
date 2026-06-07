"use client";

import { WorkspaceEditorLayout } from "@/components/dashboard/workspace/editor/WorkspaceEditorLayout";
import { WorkspaceEditorProvider } from "@/components/dashboard/workspace/editor/WorkspaceEditorProvider";

export default function CodeEditorPage() {
  return (
    <WorkspaceEditorProvider>
      <WorkspaceEditorLayout />
    </WorkspaceEditorProvider>
  );
}
