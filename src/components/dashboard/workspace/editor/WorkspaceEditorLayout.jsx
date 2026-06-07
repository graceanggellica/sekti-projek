"use client";

import { Alert, Box, Container, LoadingOverlay, ActionIcon, Tooltip } from "@mantine/core";
import { IconLock } from "@tabler/icons-react";

import { CenterToast } from "./CenterToast";
import { CreateFileModal } from "./CreateFileModal";
import { EditorPane } from "./EditorPane";
import { MobileAiDrawer } from "./MobileAiDrawer";
import { ResizerHandle } from "./ResizerHandle";
import { AiPanel } from "./AiPanel";

import { useWorkspaceEditorContext } from "./WorkspaceEditorProvider";

export function WorkspaceEditorLayout() {
  const { showWorkspaceLoading, toast, containerRef, isSmall, editorWidthPct, isReadOnly, projectHasSubmissions, aiPanelOpen, setAiPanelOpen } = useWorkspaceEditorContext();

  return (
    <Box style={{ 
      position: "fixed", 
      top: 0, 
      left: 0, 
      right: 0, 
      bottom: 0, 
      height: "100vh", 
      overflow: "hidden",
      backgroundColor: "var(--mantine-color-body)",
      zIndex: 100
    }}>
      <style dangerouslySetInnerHTML={{ __html: `
        html, body { 
          overflow: hidden !important; 
          height: 100% !important; 
          margin: 0 !important; 
          padding: 0 !important; 
        }
        #root, [data-mantine-root] {
          height: 100% !important;
        }
      `}} />
      <LoadingOverlay
        visible={showWorkspaceLoading}
        zIndex={1000}
        overlayProps={{ backgroundOpacity: 0.75, blur: 2 }}
        loaderProps={{ size: "lg", color: "teal" }}
      />
      <CenterToast open={toast.open} message={toast.message} kind={toast.kind} />

      <Container
        fluid
        style={{
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          paddingTop: "64px", // Navbar height estimate
          paddingBottom: "10px",
          paddingLeft: "10px",
          paddingRight: "10px",
          boxSizing: "border-box",
          pointerEvents: showWorkspaceLoading ? "none" : "auto",
          filter: showWorkspaceLoading ? "blur(1px)" : "none",
          transition: "filter 150ms ease",
        }}
      >

        <Box
          ref={containerRef}
          style={{
            height: "100%",
            display: "flex",
            position: "relative",
            minHeight: 0,
            overflow: "hidden",
          }}
        >

          <Box
            style={{
              width: isSmall ? "100%" : (aiPanelOpen ? `calc(${editorWidthPct}% - 5px)` : "100%"),
              display: "flex",
              flexDirection: "column",
              height: "100%",
              minWidth: 0,
              transition: "width 150ms ease",
            }}
          >
            <EditorPane />
          </Box>

          {!isSmall && aiPanelOpen && <ResizerHandle />}

          {!isSmall && aiPanelOpen && (
            <Box style={{ flex: 1, display: "flex", flexDirection: "column", height: "100%", minWidth: 0 }}>
              <AiPanel />
            </Box>
          )}
        </Box>

        {isSmall && <MobileAiDrawer />}

        <CreateFileModal />
      </Container>
    </Box>
  );
}