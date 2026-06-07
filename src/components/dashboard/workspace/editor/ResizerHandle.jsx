"use client";

import { Box } from "@mantine/core";
import { IconGripHorizontal } from "@tabler/icons-react";

import { useWorkspaceEditorContext } from "./WorkspaceEditorProvider";

export function ResizerHandle() {
  const { handleMouseDown, isResizing } = useWorkspaceEditorContext();

  return (
    <Box
      onMouseDown={handleMouseDown}
      style={{
        width: 10,
        cursor: "col-resize",
        backgroundColor: isResizing ? "#20c997" : "#e9ecef",
        height: "100%",
        zIndex: 10,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        userSelect: "none",
        flexShrink: 0,
      }}
      title="Drag to resize"
    >
      <IconGripHorizontal size={14} color="#555" />
    </Box>
  );
}
