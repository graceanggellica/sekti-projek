"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Box, Text, Stack, Group, ThemeIcon } from "@mantine/core";
import { IconTrophy, IconStar, IconMoodSmileBeam } from "@tabler/icons-react";

export default function CelebrationEffect({ 
  visible, 
  onComplete, 
  title = "Selamat!", 
  message = "Anda mendapatkan XP!", 
  type = "xp" 
}) {
  const [show, setShow] = useState(visible);

  useEffect(() => {
    setShow(visible);
    if (visible) {
      const timer = setTimeout(() => {
        setShow(false);
        if (onComplete) onComplete();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [visible, onComplete]);

  return (
    <AnimatePresence>
      {show && (
        <Box
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            zIndex: 9999,
            pointerEvents: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          {/* Confetti-like particles and emojis using Framer Motion */}
          {[...Array(40)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ 
                x: "50vw", 
                y: "100vh", 
                scale: 0, 
                rotate: 0,
                opacity: 1
              }}
              animate={{ 
                x: `${Math.random() * 100}vw`, 
                y: `${Math.random() * 100}vh`, 
                scale: Math.random() * 1.5 + 0.5,
                rotate: Math.random() * 720,
                opacity: [1, 1, 0]
              }}
              transition={{ 
                duration: Math.random() * 2.5 + 1.5, 
                ease: "easeOut" 
              }}
              style={{
                position: "absolute",
                fontSize: Math.random() * 20 + 10,
                zIndex: 9998,
              }}
            >
              {i % 6 === 0 ? "🎉" : i % 6 === 1 ? "🎊" : i % 6 === 2 ? "🎺" : i % 6 === 3 ? "⭐" : i % 6 === 4 ? "✨" : "🔥"}
            </motion.div>
          ))}
          
          {/* Color Paper Bits */}
          {[...Array(30)].map((_, i) => (
            <motion.div
              key={`paper-${i}`}
              initial={{ x: "50vw", y: "100vh", opacity: 1 }}
              animate={{ 
                x: `${Math.random() * 100}vw`, 
                y: `${Math.random() * 100}vh`,
                rotate: Math.random() * 360,
                opacity: [1, 1, 0]
              }}
              transition={{ duration: 3, ease: "easeOut" }}
              style={{
                position: "absolute",
                width: 8,
                height: 12,
                backgroundColor: ["#12b886", "#3b82f6", "#fab005", "#fa5252", "#be4bdb"][i % 5],
              }}
            />
          ))}

          {/* Floating Stars */}
          {[...Array(12)].map((_, i) => (
            <motion.div
              key={`star-${i}`}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ 
                scale: [0, 1.2, 0], 
                opacity: [0, 1, 0],
                x: (Math.random() - 0.5) * 600,
                y: (Math.random() - 0.5) * 600,
              }}
              transition={{ duration: 2, delay: Math.random() * 1, repeat: 1 }}
              style={{ position: "absolute" }}
            >
              <IconStar size={30} color={["#fab005", "#ffd43b"][i % 2]} fill={["#fab005", "#ffd43b"][i % 2]} />
            </motion.div>
          ))}

          {/* Main Celebration Banner */}
          <motion.div
            initial={{ scale: 0, y: 100, rotate: -10 }}
            animate={{ 
              scale: 1, 
              y: 0, 
              rotate: 0,
              transition: { type: "spring", stiffness: 260, damping: 20 }
            }}
            exit={{ scale: 0, opacity: 0, transition: { duration: 0.3 } }}
          >
            <Paper
              shadow="xl"
              p="xl"
              radius="32px"
              style={{
                background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
                border: "4px solid #12b886",
                boxShadow: "0 20px 50px rgba(18, 184, 134, 0.3)",
                textAlign: "center",
                minWidth: 320,
                pointerEvents: "auto"
              }}
            >
              <Stack align="center" gap="md">
                <motion.div
                  animate={{ 
                    y: [0, -20, 0],
                    rotate: [0, 10, -10, 0]
                  }}
                  transition={{ duration: 0.6, repeat: Infinity, repeatType: "mirror" }}
                >
                  <ThemeIcon size={80} radius="xl" color="teal" variant="filled">
                    {type === "level" ? <IconTrophy size={50} /> : <IconMoodSmileBeam size={50} />}
                  </ThemeIcon>
                </motion.div>

                <Stack gap={4}>
                  <Text fw={1000} size="32px" variant="gradient" gradient={{ from: 'teal', to: 'blue', deg: 45 }} style={{ letterSpacing: "-1px" }}>
                    {title}
                  </Text>
                  <Text fw={700} c="dark.6" size="lg">
                    {message}
                  </Text>
                </Stack>

                <motion.div
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <Box 
                    py={8} px={20} 
                    style={{ 
                      borderRadius: 100, 
                      backgroundColor: "#12b886", 
                      color: "white", 
                      fontWeight: 900,
                      boxShadow: "0 4px 12px rgba(18, 184, 134, 0.4)"
                    }}
                  >
                    MANTAP! 🚀
                  </Box>
                </motion.div>
              </Stack>
            </Paper>
          </motion.div>
        </Box>
      )}
    </AnimatePresence>
  );
}

// Small helper component to ensure Mantine Paper is available
function Paper({ children, ...props }) {
  const { Paper: MantinePaper } = require("@mantine/core");
  return <MantinePaper {...props}>{children}</MantinePaper>;
}
