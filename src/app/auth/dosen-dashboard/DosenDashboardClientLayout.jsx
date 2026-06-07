"use client";

import { useEffect, useState, useCallback } from "react";
import { Box, Flex, Stack, Drawer, ScrollArea } from "@mantine/core";
import { useMediaQuery, useDisclosure } from "@mantine/hooks";
import DosenDashboardNavbar from "@/components/dosen-dashboard/DosenDashboardNavbar";
import DosenDashboardSidebar from "@/components/dosen-dashboard/DosenDashboardSidebar";

// Layout ini akan membungkus semua 'page.jsx' di dalamnya
export default function DosenDashboardClientLayout({ children }) {
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [drawerOpened, { open: openDrawer, close: closeDrawer }] = useDisclosure(false);
  const isMobile = useMediaQuery("(max-width: 992px)");

  const SIDEBAR_WIDTH_EXPANDED = 280;
  const SIDEBAR_WIDTH_COLLAPSED = 80;

  useEffect(() => {
    try {
      const stored = localStorage.getItem("dosen:sidebar-collapsed");
      if (stored !== null) {
        setSidebarCollapsed(stored === "true");
      }
    } catch { }
  }, []);

  const handleToggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("dosen:sidebar-collapsed", String(next));
      } catch { }
      return next;
    });
  }, []);

  return (
    <Box
      style={{
        height: "100vh",
        background: "#f4f5f7",
        overflow: "hidden",
      }}
    >
      {/* Drawer untuk tampilan mobile */}
      {isMobile && (
        <Drawer opened={drawerOpened} onClose={closeDrawer} size="auto" withCloseButton={false}>
          <DosenDashboardSidebar isMobile={isMobile} />
        </Drawer>
      )}

      <Flex>
        {/* Sidebar */}
        {!isMobile && (
          <Box
            component="aside"
            style={{
              width: isSidebarCollapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED,
              transition: "width 0.3s ease",
              flexShrink: 0,
            }}
          >
            <DosenDashboardSidebar isCollapsed={isSidebarCollapsed} onToggle={handleToggleSidebar} isMobile={isMobile} />
          </Box>
        )}

        {/* Konten Utama */}
        <Box component="main" style={{ flex: 1, height: "100vh", display: "flex", flexDirection: "column" }}>
            <DosenDashboardNavbar onMobileNavOpen={openDrawer} />

          <ScrollArea style={{ flex: 1 }}>
            <Stack
              gap="md"
              px={isMobile ? "md" : "xl"}
              pb={isMobile ? "md" : "xl"}
              pt={0}
            >
              {children} {/* Di sinilah konten dari page.jsx akan tampil */}
            </Stack>
          </ScrollArea>
        </Box>
      </Flex>
    </Box>
  );
}
