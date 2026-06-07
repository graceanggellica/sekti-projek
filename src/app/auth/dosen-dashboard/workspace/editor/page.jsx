"use client";

import { Suspense } from "react"; // 1. Import Suspense
import { WorkspaceEditorLayout } from "@/components/dashboard/workspace/editor/WorkspaceEditorLayout";
import { WorkspaceEditorProvider } from "@/components/dashboard/workspace/editor/WorkspaceEditorProvider";
import { LoadingOverlay } from "@mantine/core"; // (Opsional) Tambahkan loading indicator

export default function DosenWorkspaceEditorPage() {
  return (
    // 2. Bungkus komponen dengan Suspense
    <Suspense fallback={<LoadingOverlay visible />}>
      <WorkspaceEditorProvider basePath="/auth/dosen-dashboard/workspace/editor" allowCopyPaste>
        <WorkspaceEditorLayout />
      </WorkspaceEditorProvider>
    </Suspense>
  );
}
