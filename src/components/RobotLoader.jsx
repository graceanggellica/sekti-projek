import React from "react";
import { motion } from "framer-motion";
import { Box, Center, Stack, Text, Group } from "@mantine/core";

const RobotLoader = () => {
  return (
    <Center h={450} pt={30}>
      <Stack align="center" gap={0}>
        {/* Floating Container */}
        <Box pos="relative" w={240} h={300} style={{ display: 'flex', justifyContent: 'center' }}>
          
          {/* Chat Symbol */}
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
              duration: 0.6,
              delay: 0.3,
              repeat: Infinity,
              repeatType: "reverse",
              repeatDelay: 3,
            }}
            style={{
              position: "absolute",
              top: 40,
              right: -20,
              width: 70, // Wider chat bubble
              height: 46,
              zIndex: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(135deg, #ffffff, #f8fafc)",
              borderRadius: "24px 24px 24px 4px", // Rounded with a tail on bottom-left
              boxShadow: "0 8px 16px rgba(14, 165, 233, 0.2)",
              border: "2px solid #38bdf8",
            }}
          >
            {/* Animated Dots inside the Chat Symbol */}
            <Group gap={6}>
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  animate={{ 
                    y: [0, -4, 0],
                    backgroundColor: ["#38bdf8", "#2563eb", "#38bdf8"]
                  }}
                  transition={{ 
                    duration: 0.8, 
                    repeat: Infinity, 
                    delay: i * 0.15 
                  }}
                  style={{ 
                    width: 8, 
                    height: 8, 
                    borderRadius: "50%" 
                  }}
                />
              ))}
            </Group>
          </motion.div>

          {/* Main Robot Head */}
          <motion.div
            animate={{ y: [0, -22, 0], rotate: [-8, 8, -8] }}
            transition={{ 
              duration: 2.5, 
              repeat: Infinity, 
              ease: "easeInOut" 
            }}
            style={{ position: 'absolute', bottom: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 5 }}
          >
            {/* Holographic Halo */}
            <motion.div
               animate={{ opacity: [0.4, 0.8, 0.4], scale: [0.9, 1.1, 0.9] }}
               transition={{ duration: 2.5, repeat: Infinity }}
               style={{ position: "absolute", top: -35, width: 70, height: 20, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(6,182,212,0.6) 0%, transparent 70%)", zIndex: 1 }}
            />

            {/* Antenna */}
            <Box style={{ width: 8, height: 28, background: "linear-gradient(to bottom, #06b6d4, #3b82f6)", borderRadius: "6px 6px 0 0", zIndex: 2 }} />

            {/* Head */}
            <Box
              style={{
                width: 150,
                height: 120,
                background: "linear-gradient(135deg, #ffffff, #e0f2fe)",
                borderRadius: "45px",
                border: "4px solid #bae6fd",
                position: "relative",
                zIndex: 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 15px 35px rgba(59, 130, 246, 0.25)",
              }}
            >
              {/* Visor / Face Screen */}
              <Box
                style={{
                  width: "82%",
                  height: "68%",
                  background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
                  borderRadius: "28px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                  boxShadow: "inset 0 0 20px rgba(6, 182, 212, 0.5)",
                  position: "relative",
                  overflow: "hidden"
                }}
              >
                {/* Screen Reflection */}
                <Box style={{ position: "absolute", top: -10, left: -20, width: "150%", height: "45%", background: "linear-gradient(to bottom, rgba(255,255,255,0.15), transparent)", transform: "rotate(-12deg)" }} />

                <Group gap={28} style={{ position: "relative" }}>

                  {/* Left Eye */}
                  <motion.div
                    animate={{ 
                      scaleY: [1, 0.1, 1, 1, 1], 
                    }}
                    transition={{ duration: 4, repeat: Infinity, times: [0, 0.05, 0.1, 0.5, 1] }}
                    style={{ width: 22, height: 22, backgroundColor: "#22d3ee", borderRadius: "50%", boxShadow: "0 0 15px #22d3ee" }}
                  />
                  {/* Right Eye */}
                  <motion.div
                    animate={{ 
                      scaleY: [1, 0.1, 1, 1, 1], 
                    }}
                    transition={{ duration: 4, repeat: Infinity, times: [0, 0.05, 0.1, 0.5, 1] }}
                    style={{ width: 22, height: 22, backgroundColor: "#22d3ee", borderRadius: "50%", boxShadow: "0 0 15px #22d3ee" }}
                  />
                </Group>
                
                {/* Happy Mouth */}
                <motion.div
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  style={{ 
                    width: 26, 
                    height: 12, 
                    borderBottom: "4px solid #22d3ee", 
                    borderRadius: "50%", 
                    boxShadow: "0 4px 8px -2px rgba(34, 211, 238, 0.6)",
                    marginTop: 4 
                  }}
                />
              </Box>
              
              {/* Ear pieces */}
              <Box style={{ position: "absolute", left: -10, width: 10, height: 35, backgroundColor: "#06b6d4", borderRadius: "6px 0 0 6px" }} />
              <Box style={{ position: "absolute", right: -10, width: 10, height: 35, backgroundColor: "#06b6d4", borderRadius: "0 6px 6px 0" }} />
            </Box>
          </motion.div>
          
          {/* Floor Shadow */}
          <motion.div
            animate={{ scale: [1, 0.8, 1], opacity: [0.2, 0.1, 0.2] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            style={{
              position: "absolute",
              bottom: 25,
              left: "50%",
              transform: "translateX(-50%)",
              width: 100,
              height: 12,
              backgroundColor: "#000",
              borderRadius: "50%",
              filter: "blur(5px)"
            }}
          />
        </Box>

        {/* Loading Text */}
        <Stack align="center" gap={4} mt={10}>
          <Text
            fw={900}
            size="xl"
            variant="gradient"
            gradient={{ from: "blue.6", to: "cyan.5" }}
            style={{ 
              letterSpacing: "2px",
            }}
          >
            MENGAMBIL DATA...
          </Text>
          <Text size="xs" fw={700} c="dark.9" tt="uppercase" ls={1}>
            Mohon tunggu sebentar ya!
          </Text>
        </Stack>
      </Stack>
    </Center>
  );
};

export default RobotLoader;
