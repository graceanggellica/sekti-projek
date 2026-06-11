"use client";
export const dynamic = 'force-static';

import React, { useState, useEffect } from "react";
import { Container, Title, Text, Flex, Center, Box, Modal, Button, Checkbox, ScrollArea, Paper, Group, Stack, Image } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { motion } from "framer-motion";
import RegisterForm from "../RegisterForm";
import { ENABLE_DOSEN_REGISTER } from "@/lib/featureFlags";
import Link from "next/link";


function MouseTrail() {
  const [trails, setTrails] = useState([]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      const id = Math.random();
      setTrails(prev => [...prev.slice(-12), { id, x: e.clientX, y: e.clientY }]);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <Box style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 9999 }}>
      {trails.map(t => (
        <motion.div
          key={t.id}
          initial={{ opacity: 1, scale: 0.5 }}
          animate={{ opacity: 0, scale: 1.5 }}
          transition={{ duration: 0.6 }}
          style={{
            position: 'absolute',
            left: t.x - 10,
            top: t.y - 10,
            color: '#10b981',
            fontSize: '18px',
            textShadow: "0 0 10px rgba(16, 185, 129, 0.5)"
          }}
        >
          ✦
        </motion.div>
      ))}
    </Box>
  );
}

function Atmosphere() {
  return (
    <>
      <Box style={{
        position: 'absolute', top: '-10%', left: '-5%', width: '60%', height: '60%',
        borderRadius: '50%', background: 'radial-gradient(circle, rgba(16, 185, 129, 0.25) 0%, transparent 70%)',
        filter: 'blur(80px)', zIndex: 0, animation: 'floatAround 12s infinite ease-in-out'
      }} />
      <Box style={{
        position: 'absolute', bottom: '-15%', right: '-5%', width: '45%', height: '45%',
        borderRadius: '50%', background: 'radial-gradient(circle, rgba(34, 139, 230, 0.15) 0%, transparent 70%)',
        filter: 'blur(80px)', zIndex: 0, animation: 'floatAround 15s infinite ease-in-out reverse'
      }} />
    </>
  );
}



function RightSideClouds() {
  return (
    <Box
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        width: "100%",
        height: "250px",
        zIndex: 0,
        pointerEvents: "none",
        display: "flex",
        alignItems: "flex-end",
        opacity: 0.7,
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1000 250"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <path d="M0 150 Q 250 80 500 150 T 1000 120 L 1000 250 L 0 250 Z" fill="#e0f2fe" />
        <path d="M0 180 Q 200 120 450 180 T 1000 150 L 1000 250 L 0 250 Z" fill="#bae6fd" opacity="0.6" />
        <path d="M0 210 Q 300 160 600 210 T 1000 180 L 1000 250 L 0 250 Z" fill="#7dd3fc" opacity="0.4" />
      </svg>
    </Box>
  );
}

function CuteRocket({ isFlying }) {
  return (
    <Box
      style={{
        position: "absolute",
        bottom: "-5px",
        right: "10%",
        zIndex: 30,
        animation: isFlying ? "flyAcross 2.5s ease-in-out forwards" : "floatRocket 4s ease-in-out infinite",
        filter: "drop-shadow(0 15px 25px rgba(244, 63, 94, 0.25))",
      }}
    >
      {/* Dashed Loop Line (Melingkar ke atas hidung roket membentuk loop 'e' lalu ke kanan) */}
      <svg
        width="600"
        height="400"
        viewBox="-100 -200 600 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          position: "absolute",
          top: "-200px",
          left: "-100px",
          zIndex: -1,
          opacity: isFlying ? 0 : 1,
          filter: isFlying ? "blur(6px)" : "none",
          transition: "opacity 2s ease-in, filter 1s ease",
        }}
      >
        <path
          d="M 75.5 24.5 C 150 -20, 50 -150, 0 -80 C -40 -10, 100 40, 150 -20 C 250 -100, 350 -150, 500 -150"
          stroke="#10b981"
          strokeWidth="3"
          strokeDasharray="8 6"
          strokeLinecap="round"
          opacity="0.6"
          style={{ animation: "dashLoop 1.5s linear infinite" }}
        />
      </svg>

      {/* Rocket Image (Diputar dan Diskalakan dari titik tengah) */}
      <Box style={{ transform: "rotate(45deg) scale(0.9)", transformOrigin: "50px 50px" }}>
        <svg width="100" height="100" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Rocket Body */}
          <path d="M50 10 Q 65 30 65 60 C 65 75 50 85 50 85 C 50 85 35 75 35 60 Q 35 30 50 10 Z" fill="#ffffff" stroke="#f43f5e" strokeWidth="4" strokeLinejoin="round" />
          {/* Window */}
          <circle cx="50" cy="45" r="10" fill="#e0f2fe" stroke="#3b82f6" strokeWidth="3" />
          {/* Window Shine */}
          <path d="M45 40 Q 50 38 53 42" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          {/* Left Fin */}
          <path d="M35 60 Q 15 65 20 85 L 40 75 Z" fill="#f43f5e" stroke="#f43f5e" strokeWidth="2" strokeLinejoin="round" />
          {/* Right Fin */}
          <path d="M65 60 Q 85 65 80 85 L 60 75 Z" fill="#f43f5e" stroke="#f43f5e" strokeWidth="2" strokeLinejoin="round" />
          {/* Flame */}
          <path d="M42 78 Q 50 105 58 78 Q 50 90 42 78 Z" fill="#fbbf24" style={{ animation: "flickerFlame 0.4s infinite alternate" }} />
          <path d="M46 78 Q 50 95 54 78 Q 50 85 46 78 Z" fill="#f97316" style={{ animation: "flickerFlame 0.3s infinite alternate-reverse" }} />
        </svg>
      </Box>
    </Box>
  );
}

function AestheticStars() {
  return (
    <Box style={{ position: "absolute", top: 0, left: "50%", width: "50%", height: "100%", pointerEvents: "none", zIndex: 10 }}>
      {/* --- KIRI CARD --- */}
      {/* Atas Kiri */}
      <Box style={{ position: "absolute", top: "15%", left: "5%", animation: "blingTwinkle 3s infinite 0.2s" }}>
        <svg width="24" height="24" viewBox="0 0 20 20" fill="#fcd34d">
          <path d="M 10 0 Q 10 10 20 10 Q 10 10 10 20 Q 10 10 0 10 Q 10 10 10 0 Z" />
        </svg>
      </Box>
      {/* Tengah Atas Kiri */}
      <Box style={{ position: "absolute", top: "35%", left: "8%", animation: "blingTwinkle 2.5s infinite 1.2s" }}>
        <svg width="18" height="18" viewBox="0 0 20 20" fill="#34d399">
          <path d="M 10 0 Q 10 10 20 10 Q 10 10 10 20 Q 10 10 0 10 Q 10 10 10 0 Z" />
        </svg>
      </Box>
      {/* Tengah Bawah Kiri */}
      <Box style={{ position: "absolute", top: "65%", left: "4%", animation: "blingTwinkle 3.5s infinite 0.7s" }}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="#fde68a">
          <path d="M 10 0 Q 10 10 20 10 Q 10 10 10 20 Q 10 10 0 10 Q 10 10 10 0 Z" />
        </svg>
      </Box>
      {/* Bawah Kiri */}
      <Box style={{ position: "absolute", bottom: "15%", left: "6%", animation: "blingTwinkle 2.8s infinite 0.4s" }}>
        <svg width="22" height="22" viewBox="0 0 20 20" fill="#10b981">
          <path d="M 10 0 Q 10 10 20 10 Q 10 10 10 20 Q 10 10 0 10 Q 10 10 10 0 Z" />
        </svg>
      </Box>

      {/* --- KANAN CARD --- */}
      {/* Atas Kanan */}
      <Box style={{ position: "absolute", top: "12%", right: "4%", animation: "blingTwinkle 2.5s infinite 1s" }}>
        <svg width="24" height="24" viewBox="0 0 20 20" fill="#fcd34d">
          <path d="M 10 0 Q 10 10 20 10 Q 10 10 10 20 Q 10 10 0 10 Q 10 10 10 0 Z" />
        </svg>
      </Box>
      {/* Tengah Atas Kanan */}
      <Box style={{ position: "absolute", top: "30%", right: "6%", animation: "blingTwinkle 3.2s infinite 0.5s" }}>
        <svg width="18" height="18" viewBox="0 0 20 20" fill="#34d399">
          <path d="M 10 0 Q 10 10 20 10 Q 10 10 10 20 Q 10 10 0 10 Q 10 10 10 0 Z" />
        </svg>
      </Box>
      {/* Tengah Bawah Kanan */}
      <Box style={{ position: "absolute", top: "55%", right: "3%", animation: "blingTwinkle 4s infinite 1.5s" }}>
        <svg width="18" height="18" viewBox="0 0 20 20" fill="#fde68a">
          <path d="M 10 0 Q 10 10 20 10 Q 10 10 10 20 Q 10 10 0 10 Q 10 10 10 0 Z" />
        </svg>
      </Box>
      {/* Bawah Kanan */}
      <Box style={{ position: "absolute", bottom: "10%", right: "5%", animation: "blingTwinkle 3.5s infinite 0.8s" }}>
        <svg width="28" height="28" viewBox="0 0 20 20" fill="#fcd34d">
          <path d="M 10 0 Q 10 10 20 10 Q 10 10 10 20 Q 10 10 0 10 Q 10 10 10 0 Z" />
        </svg>
      </Box>
    </Box>
  );
}

function RealisticCloud({ width = 150, opacity = 0.8 }) {
  return (
    <svg width={width} viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Kumpulan elips putih yang saling tumpang tindih untuk membentuk awan yang realistis */}
      <ellipse cx="60" cy="60" rx="40" ry="30" fill="#ffffff" opacity={opacity} />
      <ellipse cx="100" cy="50" rx="50" ry="40" fill="#ffffff" opacity={opacity} />
      <ellipse cx="150" cy="65" rx="35" ry="25" fill="#ffffff" opacity={opacity} />
      <ellipse cx="120" cy="70" rx="40" ry="20" fill="#ffffff" opacity={opacity} />
      <ellipse cx="80" cy="75" rx="40" ry="20" fill="#ffffff" opacity={opacity} />
    </svg>
  );
}

function LeftSideClouds() {
  return (
    <>
      <Box style={{ position: "absolute", top: "6%", left: "4%", zIndex: 0, animation: "driftCloud1 35s ease-in-out infinite", filter: "blur(0.5px) drop-shadow(0 4px 12px rgba(0,0,0,0.04))" }}>
        <RealisticCloud width={160} opacity={1} />
      </Box>
      <Box style={{ position: "absolute", top: "8%", right: "3%", zIndex: 0, animation: "driftCloud2 45s ease-in-out infinite alternate", filter: "blur(1px) drop-shadow(0 6px 14px rgba(0,0,0,0.03))" }}>
        <RealisticCloud width={140} opacity={0.95} />
      </Box>
      <Box style={{ position: "absolute", top: "24%", left: "2%", zIndex: 0, animation: "driftCloud3 40s ease-in-out infinite 2s", filter: "blur(0.5px) drop-shadow(0 5px 10px rgba(0,0,0,0.04))" }}>
        <RealisticCloud width={180} opacity={1} />
      </Box>
      <Box style={{ position: "absolute", top: "28%", right: "4%", zIndex: 0, animation: "driftCloud4 50s ease-in-out infinite 1s", filter: "blur(1px) drop-shadow(0 4px 12px rgba(0,0,0,0.03))" }}>
        <RealisticCloud width={150} opacity={0.9} />
      </Box>
    </>
  );
}

function LeftSideLandscape() {
  return (
    <Box
      style={{
        position: "absolute",
        bottom: 0,
        left: "-21%",
        width: "130%",
        height: "60vh",
        zIndex: 5,
        pointerEvents: "none",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <Image
        src="/images/Gunung-Rinjani.png"
        alt="Gunung Rinjani"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "center top",
          zIndex: -1,
        }}
      />
    </Box>
  );
}

export default function RegisterPage() {
  const [opened, { open, close }] = useDisclosure(false);
  const [agreed, setAgreed] = useState(false);
  const [isFlying, setIsFlying] = useState(false);

  const handleAgree = () => {
    setAgreed(true);
    close();
  };

  return (
    <Box
      style={{
        minHeight: "100vh",
        height: "100vh",
        display: "flex",
        background: "linear-gradient(135deg, #bae6fd 0%, #99f6e4 50%, #bbf7d0 100%)",
        overflow: "hidden",
        position: "relative"
      }}
    >
      <MouseTrail />
      <Atmosphere />
      <AestheticStars />

      {/* Left Side - Branding */}
      <Box
        style={{
          flex: "0 0 50%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          padding: "40px",
          position: "relative",
          zIndex: 1
        }}
        visibleFrom="md"
      >
        <LeftSideLandscape />
        <LeftSideClouds />
        <Stack align="center" gap={30} style={{
          position: "relative",
          zIndex: 10,
          width: "100%",
          justifyContent: "center",
          marginTop: "-150px",
          animation: "bouncyEntry 1.2s cubic-bezier(0.34, 1.56, 0.64, 1)"
        }}>
          <Link href="/" style={{ textDecoration: "none", cursor: "pointer" }}>
            <Image
              src="/logo/logosekti1.png"
              alt="SEKTI Logo"
              w={300}
              fit="contain"
              style={{ cursor: "pointer" }}
            />
          </Link>

          <Stack align="center" gap="md">
            <Title order={1} size="h1" ta="center" c="teal.8" style={{ fontWeight: 800 }}>
              Bergabung dengan SEKTI
            </Title>
            <Text size="lg" ta="center" c="teal.7" maw={500} style={{ fontWeight: 600, lineHeight: 1.4 }}>
              Mulai perjalanan belajar coding Anda bersama AI Assistant
            </Text>
            <Text size="md" ta="center" c="gray.7" maw={450} style={{ opacity: 0.9, fontWeight: 500 }}>
              Daftar sekarang dan dapatkan akses ke materi pembelajaran interaktif, quiz, video tutorial, dan coding challenges
            </Text>
          </Stack>
        </Stack>
      </Box>

      {/* Right Side - Form */}
      <Box
        style={{
          flex: "0 0 50%",
          display: "flex",
          flexDirection: "column",
          background: "rgba(255, 255, 255, 0.4)",
          backdropFilter: "blur(30px)",
          animation: "bouncyEntryRight 1.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
          overflow: "hidden",
          justifyContent: "center",
          position: "relative",
          zIndex: 2,
          boxShadow: "-10px 0 50px rgba(0, 0, 0, 0.02)",
          borderLeft: "1px solid rgba(16, 185, 129, 0.1)"
        }}
      >
        <RightSideClouds />
        <Box style={{ padding: "10px 20px", position: "relative", zIndex: 2, overflow: "hidden", maxHeight: "100vh" }}>
          <CuteRocket isFlying={isFlying} />
          <Container size={620} w="100%">
            <Flex direction="column" justify="center">
              <Paper
                withBorder
                shadow="sm"
                p={16}
                radius="md"
                style={{
                  border: "1.5px solid rgba(16, 184, 134, 0.15)",
                  backgroundColor: "rgba(255,255,255,0.75)",
                  backdropFilter: "blur(12px)",
                  transition: "box-shadow 0.3s ease, transform 0.3s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow = "0 20px 40px rgba(18, 184, 134, 0.18)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "none";
                  e.currentTarget.style.boxShadow = "";
                }}
              >
                <Stack gap={6}>
                  <Stack gap="0" style={{ marginBottom: "4px" }}>
                    <Title order={2} ta="center" fw={800} c="dark.8" size="h4">
                      Buat Akun Baru
                    </Title>
                    <Text c="gray.7" ta="center" size="10px" fw={700}>
                      {ENABLE_DOSEN_REGISTER ? "Daftar sebagai Dosen atau Mahasiswa" : "Daftar sebagai Mahasiswa"}
                    </Text>
                  </Stack>

                  <RegisterForm agreed={agreed} open={open} onNextStep={() => setIsFlying(true)} />

                  <Group justify="center" mt={2}>
                    <Link href="/" style={{ textDecoration: "none" }}>
                      <Text size="xs" c="gray.7" fw={800} style={{ cursor: "pointer", opacity: 0.9 }}>
                        ← Kembali ke Beranda
                      </Text>
                    </Link>
                  </Group>
                </Stack>
              </Paper>
            </Flex>
          </Container>
        </Box>
      </Box>

      <Modal
        opened={opened}
        onClose={close}
        title={<Text fw={600} size="lg" c="teal.6">Syarat dan Ketentuan</Text>}
        size="lg"
        centered
        scrollAreaComponent={ScrollArea.Autosize}
      >
        <ScrollArea.Autosize mah={400} mx="auto">
          <Text size="sm">
            Dengan melakukan registrasi dan login, Anda menyetujui syarat dan ketentuan penggunaan aplikasi SEKTi...
          </Text>
        </ScrollArea.Autosize>
        <Flex justify="flex-end" mt="lg">
          <Button variant="filled" color="teal" onClick={handleAgree}>Saya Setuju</Button>
        </Flex>
      </Modal>

      <style jsx global>{`
        @keyframes bouncyEntry {
          from { opacity: 0; transform: translateX(-60px) scale(0.9) rotate(-2deg); }
          to { opacity: 1; transform: translateX(0) scale(1) rotate(0deg); }
        }

        @keyframes bouncyEntryRight {
          from { opacity: 0; transform: translateX(60px) scale(0.9) rotate(2deg); }
          to { opacity: 1; transform: translateX(0) scale(1) rotate(0deg); }
        }

        @keyframes floatAround {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          50% { transform: translate(15px, -15px) rotate(2deg); }
        }

        @keyframes swayGrass {
          0%, 100% { transform: rotate(-3deg) scale(1); }
          50% { transform: rotate(3deg) scale(1.05); }
        }

        @keyframes dashLoop {
          from { stroke-dashoffset: 28; }
          to { stroke-dashoffset: 0; }
        }

        @keyframes floatBulb {
          0%, 100% { transform: translateY(0) scale(0.9); }
          50% { transform: translateY(-10px) scale(0.95); }
        }

        @keyframes flickerBulbGlow {
          from { opacity: 0.2; transform: scale(0.9); }
          to { opacity: 0.5; transform: scale(1.1); }
        }

        @keyframes blinkBulbSparkle {
          0% { opacity: 0.1; }
          100% { opacity: 1; }
        }

        @keyframes blingTwinkle {
          0%, 100% { transform: scale(0.8) rotate(0deg); opacity: 0.1; }
          50% { transform: scale(1.2) rotate(15deg); opacity: 0.4; }
        }

        @keyframes floatRocket {
          0%, 100% { transform: translateY(0) rotate(15deg); }
          50% { transform: translateY(-12px) rotate(18deg); }
        }

        @keyframes flyAcross {
          0% { transform: translate(0, 0) rotate(15deg) scale(1); opacity: 1; }
          20% { transform: translate(-80px, 50px) rotate(-20deg) scale(0.9); opacity: 1; }
          100% { transform: translate(1200px, -600px) rotate(70deg) scale(0.6); opacity: 0; }
        }

        @keyframes flickerFlame {
          0% { transform: scaleY(1); opacity: 0.8; }
          100% { transform: scaleY(1.2); opacity: 1; }
        }

        @keyframes driftCloud1 {
          0%, 100% { transform: translateX(0) translateY(0); }
          50% { transform: translateX(100px) translateY(-10px); }
        }

        @keyframes driftCloud2 {
          0%, 100% { transform: translateX(0) translateY(0); }
          50% { transform: translateX(-120px) translateY(15px); }
        }

        @keyframes driftCloud3 {
          0%, 100% { transform: translateX(0) translateY(0); }
          50% { transform: translateX(80px) translateY(5px); }
        }

        @keyframes driftCloud4 {
          0%, 100% { transform: translateX(0) translateY(0); }
          50% { transform: translateX(-20px) translateY(-10px); }
        }
      `}</style>
    </Box>
  );
}
