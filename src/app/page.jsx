"use client";

import React from "react";
import Link from "next/link";
import { MantineProvider, Container, Group, Box, Title, Text, Button, Badge, Card, Grid, Image, Stack, ThemeIcon, Divider, Anchor } from "@mantine/core";
import {
  IconCode, IconMessageCircle, IconChartLine, IconSparkles,
  IconBook2, IconQuestionMark, IconPlayerPlay, IconTerminal2,
  IconArrowRight, IconLogin, IconUserPlus, IconVideo, IconRocket,
  IconBraces, IconPlus, IconHeart, IconStar
} from "@tabler/icons-react";


// Inline SVG logo placeholder (data URL)
const LOGO_DATA_URL =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
  <svg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'>
    <defs>
      <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0%' stop-color='#12b886'/>
        <stop offset='100%' stop-color='#228be6'/>
      </linearGradient>
    </defs>
    <rect rx='16' width='80' height='80' fill='url(#g)'/>
    <text x='50%' y='54%' font-family='var(--font-outfit),Segoe UI,Arial' font-size='34' text-anchor='middle' fill='white' font-weight='700'>S</text>
  </svg>`);

// Small helper components
function SectionTitle({ label, title, description, titleMaxWidth = 600 }) {
  return (
    <Stack gap={6} align="flex-start" mb={40}>
      {label && (
        <Badge
          variant="light"
          color="teal"
          size="lg"
          radius="xl"
          style={{
            backgroundColor: 'rgba(18, 184, 134, 0.08)',
            color: '#12b886',
            fontSize: '9px',
            fontWeight: 700,
            padding: '8px 12px',
            letterSpacing: '0.5px'
          }}
        >
          {label}
        </Badge>
      )}
      <Title order={2} style={{
        fontSize: 'clamp(1.2rem, 3vw, 1.8rem)',
        fontWeight: 700,
        lineHeight: 1.4,
        color: '#1e293b',
        maxWidth: titleMaxWidth
      }}>
        {title}
      </Title>
      {description && (
        <Text size="sm" c="gray.5" fw={500} maw={550} style={{ lineHeight: 1.6 }}>
          {description}
        </Text>
      )}
    </Stack>
  );
}

// Simple Elegant Divider
function SectionDivider({ flip = false, color = "#f8fafc" }) {
  return (
    <Box style={{
      height: '1px',
      width: '100%',
      background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
      opacity: 0.3,
      backgroundColor: flip ? color : 'white'
    }} />
  );
}

// Programmer-themed Aesthetic Attributes
function ProgrammerAttribute({ icon, top, left, right, bottom, size = 24, delay = 0, type = 'float' }) {
  const [duration, setDuration] = React.useState(8);
  const animationName = type === 'twinkle' ? 'twinkleScale' : 'floatAround';

  React.useEffect(() => {
    setDuration(Math.random() * 4 + 6);
  }, []);

  return (
    <Box
      style={{
        position: 'absolute',
        top, left, right, bottom,
        color: '#10b981', // Slightly more vibrant teal
        opacity: 0.22, // Increased from 0.12 for better visibility
        zIndex: 0,
        pointerEvents: 'none',
        animation: `${animationName} ${duration}s ease-in-out ${delay}s infinite`,
        filter: 'drop-shadow(0 0 8px rgba(16, 185, 129, 0.1))'
      }}
    >
      {React.cloneElement(icon, { size })}
    </Box>
  );
}

// Aesthetic Blurred Blob
function BlurredBlob({ color, top, left, right, bottom, size = 300, delay = 0 }) {
  return (
    <Box
      style={{
        position: 'absolute',
        top, left, right, bottom,
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        filter: 'blur(80px)',
        opacity: 0.12,
        zIndex: 0,
        animation: `blobFloat 12s ease-in-out ${delay}s infinite alternate`,
        pointerEvents: 'none'
      }}
    />
  );
}

// Enhanced Background Decoration System - Fixed Hydration Error
function BackgroundDecor({ density = 30, color = "#12b886" }) {
  const [items, setItems] = React.useState([]);
  const [stars, setStars] = React.useState([]);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const symbols = [
      'const', 'async', 'await', 'function', '=>', 'import', 'export',
      'git push', 'npm install', 'React', 'SEKTi', 'AI', 'JSON', 'API',
      '<div>', '</div>', '{...}', 'log()', 'state', 'props', 'hook',
      'if (code)', 'while(true)', 'return', '[]', '{}', '()', ';', '=>', '✦'
    ];

    const newItems = [...Array(density)].map(() => ({
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      symbol: symbols[Math.floor(Math.random() * symbols.length)],
      delay: Math.random() * 10,
      duration: Math.random() * 6 + 4,
      size: Math.random() * 10 + 12,
      opacity: Math.random() * 0.08 + 0.05,
      rotate: Math.random() * 20 - 10,
    }));

    const newStars = [...Array(Math.floor(density / 2))].map(() => ({
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      delay: Math.random() * 5,
      duration: Math.random() * 3 + 2,
    }));

    setItems(newItems);
    setStars(newStars);
  }, [density]);

  if (!mounted) return null;

  return (
    <Box style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
      {items.map((item, i) => (
        <Box
          key={i}
          style={{
            position: 'absolute',
            top: item.top,
            left: item.left,
            color: color,
            opacity: item.opacity + 0.08, // Reverted to subtle visibility
            fontSize: `${item.size}px`,
            fontWeight: 900,
            fontFamily: 'monospace',
            whiteSpace: 'nowrap',
            transform: `rotate(${item.rotate}deg)`,
            animation: `twinkleScale ${item.duration}s infinite ${item.delay}s ease-in-out`,
            textShadow: `0 0 8px ${color}22` // Softer glow
          }}
        >
          {item.symbol}
        </Box>
      ))}

      {/* Small code crumbs instead of circles */}
      {stars.map((star, i) => (
        <Box
          key={`crumb-${i}`}
          style={{
            position: 'absolute',
            top: star.top,
            left: star.left,
            color: color,
            opacity: 0.25, // Reverted to subtle
            fontSize: '12px',
            fontWeight: 900,
            fontFamily: 'monospace',
            animation: `blingTwinkle ${star.duration}s infinite ${star.delay}s`,
            pointerEvents: 'none',
            userSelect: 'none'
          }}
        >
          {['+', '<', '>', '{', '}', '/', '*', '✦'][i % 8]}
        </Box>
      ))}
    </Box>
  );
}

// Floating Decor Icon
function FloatingDecor({ icon, top, left, right, bottom, delay = 0 }) {
  return (
    <Box
      style={{
        position: 'absolute',
        top, left, right, bottom,
        color: '#12b886',
        opacity: 0.25,
        zIndex: 1,
        animation: `floatAround 4s ease-in-out ${delay}s infinite`,
        pointerEvents: 'none'
      }}
    >
      {icon}
    </Box>
  );
}

function FeatureCard({ icon, title, description }) {
  return (
    <Card
      withBorder
      radius="24px"
      p="xl"
      h="100%"
      style={{
        borderColor: '#e2e8f0',
        borderWidth: '1.5px',
        boxShadow: '0 4px 24px rgba(0,0,0,0.05)',
        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: 'white'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-8px)';
        e.currentTarget.style.boxShadow = '0 25px 50px -12px rgba(0,0,0,0.1)';
        e.currentTarget.style.borderColor = '#12b88699';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'none';
        e.currentTarget.style.boxShadow = '0 4px 24px rgba(0,0,0,0.05)';
        e.currentTarget.style.borderColor = '#e2e8f0';
      }}
    >
      <Stack gap="lg">
        <ThemeIcon
          size={56}
          radius="100%"
          variant="light"
          color="teal"
          style={{
            backgroundColor: 'rgba(18, 184, 134, 0.08)',
            color: '#12b886'
          }}
        >
          {React.cloneElement(icon, { size: 28 })}
        </ThemeIcon>

        <Stack gap={8}>
          <Text fw={700} size="xl" c="dark.8" style={{ letterSpacing: '-0.2px' }}>{title}</Text>
          <Text size="md" c="gray.6" fw={500} style={{ lineHeight: 1.6 }}>
            {description}
          </Text>
        </Stack>
      </Stack>
    </Card>
  );
}

// Scroll Reveal Component
function ScrollReveal({ children, delay = 0, animation = "fadeInUp", width = "100%" }) {
  const [ref, setRef] = React.useState(null);
  const [isVisible, setIsVisible] = React.useState(false);

  React.useEffect(() => {
    if (!ref) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(ref);
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -50px 0px" }
    );

    observer.observe(ref);
    return () => observer.disconnect();
  }, [ref]);

  return (
    <div
      ref={setRef}
      style={{
        width,
        height: '100%',
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "none" :
          animation === "fadeInUp" ? "translateY(40px) scale(0.95) rotate(1deg)" :
            animation === "fadeInLeft" ? "translateX(-40px) rotate(-2deg)" :
              animation === "fadeInRight" ? "translateX(40px) rotate(2deg)" :
                animation === "scale" ? "scale(0.8) rotate(-3deg)" : "translateY(20px) scale(0.98)",
        transition: `all 1.2s cubic-bezier(0.34, 1.56, 0.64, 1) ${delay}s`,
        visibility: isVisible ? "visible" : "hidden",
        filter: isVisible ? "blur(0px)" : "blur(4px)",
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {children}
    </div>
  );
}

export default function LandingPage() {
  return (
    <MantineProvider
      theme={{
        defaultRadius: "lg",
        primaryColor: "teal",
      }}
    >
      <Box>
        {/* HEADER */}
        <Box
          component="header"
          px="md"
          py="sm"
          style={{
            position: "sticky",
            top: 0,
            zIndex: 1000,
            backgroundColor: "rgba(255, 255, 255, 0.8)",
            backdropFilter: "blur(10px)",
            borderBottom: "1px solid #f1f5f9"
          }}
        >
          <Container size="lg">
            <Group justify="space-between" align="center">
              <Group gap={8} component={Link} href="/" style={{ textDecoration: 'none' }}>
                <Image src="/logo/logosekti1.png" alt="SEKTI logo" width={190} height={57} style={{ cursor: "pointer", height: "44px", filter: "brightness(1.1) saturate(1.2)" }} />
              </Group>

              <Group gap="xs">
                {/* User avatar removed as requested */}
              </Group>
            </Group>
          </Container>
        </Box>

        <Box style={{ position: 'relative' }}>
          {/* BackgroundDecor removed from here to keep top clean */}
          <style dangerouslySetInnerHTML={{
            __html: `
          @keyframes floatAround {
            0%, 100% { transform: translate(0, 0) rotate(0deg); }
            33% { transform: translate(12px, -18px) rotate(3deg); }
            66% { transform: translate(-12px, 12px) rotate(-3deg); }
          }
          @keyframes pulseSoft {
            0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.15; }
            50% { transform: scale(1.12) rotate(2deg); opacity: 0.4; }
          }
          @keyframes bounceCute {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
          }
          @keyframes blobFloat {
            0% { transform: translate(0, 0) scale(1); }
            100% { transform: translate(30px, -30px) scale(1.15); }
          }
          @keyframes twinkleScale {
            0%, 100% { transform: scale(0.7) rotate(0deg); opacity: 0.03; }
            50% { transform: scale(1.1) rotate(10deg); opacity: 0.15; }
          }
          @keyframes blingTwinkle {
            0%, 100% { transform: scale(1); opacity: 0.1; }
            50% { transform: scale(1.5); opacity: 0.6; }
          }
          @keyframes spaceFly {
            0% { transform: translate(0, 0) rotate(0deg); }
            25% { transform: translate(8px, -15px) rotate(2deg); }
            50% { transform: translate(-4px, -25px) rotate(-1deg); }
            75% { transform: translate(-12px, -10px) rotate(1deg); }
            100% { transform: translate(0, 0) rotate(0deg); }
          }
          .hero-image-animate {
            animation: spaceFly 8s ease-in-out infinite;
          }
          @keyframes aestheticFlight {
            0% { left: -10%; bottom: -10%; transform: rotate(60deg) scale(0.8); opacity: 0; }
            10% { opacity: 1; }
            50% { left: 45%; bottom: 60%; transform: rotate(45deg) scale(1.1); }
            90% { opacity: 1; }
            100% { left: 110%; bottom: -10%; transform: rotate(30deg) scale(0.8); opacity: 0; }
          }
          .orbit-rocket {
            position: absolute;
            z-index: 0;
            pointer-events: none;
            animation: aestheticFlight 12s ease-in-out infinite;
          }
        `}} />

          {/* HERO */}
          <Box
            component="section"
            pt={80}
            pb={60}
            style={{
              background: "radial-gradient(1200px 500px at 80% -10%, color-mix(in oklab, #12b886 20%, transparent), transparent), radial-gradient(900px 400px at -10% 10%, color-mix(in oklab, #228be6 15%, transparent), transparent) #ffffff",
              position: 'relative',
              overflow: 'hidden',
              zIndex: 1
            }}
          >
            {/* Circular background removed as requested */}
            {/* Programmer Attributes removed from Hero for a clean top section */}

            <Container size="lg">
              {/* ... hero content ... */}
              <Grid align="center" gutter={40}>
                <Grid.Col span={{ base: 12, md: 7 }}>
                  <ScrollReveal animation="fadeInLeft">
                    <Badge
                      variant="light"
                      color="teal"
                      size="lg"
                      radius="xl"
                      px="md"
                      py="sm"
                      style={{
                        backgroundColor: 'rgba(18, 184, 134, 0.08)',
                        color: '#12b886',
                        fontSize: '11px',
                        fontWeight: 800,
                        letterSpacing: '0.5px',
                        textTransform: 'uppercase',
                        border: '1px solid rgba(16, 185, 129, 0.1)'
                      }}
                    >
                      Platform Belajar Interaktif
                    </Badge>

                    <Title order={1} mt="xl" style={{
                      lineHeight: 1.2,
                      fontSize: 'clamp(1.8rem, 4vw, 2.5rem)',
                      fontWeight: 700,
                      color: '#1e293b'
                    }}>
                      SEKTI – Sistem Edukasi <br />
                      Coding dengan <span style={{ color: '#12b886' }}>Teknologi Interaktif</span>
                    </Title>

                    <Text mt="md" c="gray.6" size="lg" fw={500} maw={600} style={{ lineHeight: 1.6 }}>
                      Latihan coding real-time, chatbot pendamping 24/7, dan progress belajar yang terukur.
                      Semua materi dirancang menarik agar kamu fokus dan konsisten.
                    </Text>

                    <Group mt={30} gap="md">
                      <Button
                        size="md"
                        radius="md"
                        leftSection={<IconLogin size={18} />}
                        component={Link}
                        href="/auth/login"
                        style={{
                          backgroundColor: '#12b886',
                          padding: '0 20px',
                          fontSize: '14px',
                          fontWeight: 700,
                          boxShadow: '0 8px 16px -4px rgba(16, 185, 129, 0.3)',
                          transition: 'transform 0.2s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                        onMouseLeave={(e) => e.currentTarget.style.transform = 'none'}
                      >
                        Masuk
                      </Button>
                      <Button
                        size="md"
                        radius="md"
                        variant="default"
                        leftSection={<IconUserPlus size={18} color="#12b886" />}
                        component={Link}
                        href="/auth/register"
                        style={{
                          padding: '0 20px',
                          fontSize: '14px',
                          fontWeight: 700,
                          color: '#12b886',
                          border: '1px solid #e2e8f0',
                          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-2px)';
                          e.currentTarget.style.borderColor = '#12b886';
                          e.currentTarget.style.backgroundColor = 'rgba(16, 185, 129, 0.02)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'none';
                          e.currentTarget.style.borderColor = '#e2e8f0';
                          e.currentTarget.style.backgroundColor = 'white';
                        }}
                      >
                        Daftar
                      </Button>
                    </Group>

                    <Group mt={50} gap="md">
                      {[
                        { label: 'Materials', icon: <IconBook2 size={18} /> },
                        { label: 'Quiz', icon: <IconQuestionMark size={18} /> },
                        { label: 'Video', icon: <IconVideo size={18} /> },
                        { label: 'Coding Task', icon: <IconCode size={18} /> },
                      ].map((pill, i) => (
                        <Box
                          key={i}
                          px="md"
                          py="xs"
                          style={{
                            borderRadius: '12px',
                            border: '1px solid rgba(18, 184, 134, 0.2)',
                            backgroundColor: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            color: '#12b886',
                            fontWeight: 700,
                            fontSize: '14px',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                            transition: 'all 0.2s ease',
                            cursor: 'default'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-2px)';
                            e.currentTarget.style.boxShadow = '0 8px 20px rgba(18, 184, 134, 0.15)';
                            e.currentTarget.style.borderColor = 'rgba(18, 184, 134, 0.45)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'none';
                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.03)';
                            e.currentTarget.style.borderColor = 'rgba(18, 184, 134, 0.2)';
                          }}
                        >
                          {pill.icon}
                          {pill.label}
                        </Box>
                      ))}
                    </Group>
                  </ScrollReveal>
                </Grid.Col>
                <Grid.Col span={{ base: 12, md: 5 }}>
                  <ScrollReveal animation="fadeInRight" delay={0.2}>
                    <Image
                      src="/logo/icon2.png"
                      className="hero-image-animate"
                      style={{
                        filter: "drop-shadow(0 20px 40px rgba(18, 184, 134, 0.15))"
                      }}
                    />
                  </ScrollReveal>
                </Grid.Col>
              </Grid>
            </Container>
          </Box>

          <SectionDivider color="#e6fcf5" />

          {/* FEATURES */}
          <Box id="fitur" component="section" py={100} style={{
            position: 'relative',
            overflow: 'hidden',
            background: "linear-gradient(180deg, #e6fcf5 0%, #ffffff 100%)",
            zIndex: 1
          }}>
            <BackgroundDecor density={25} />
            <BlurredBlob color="#12b886" bottom="-10%" left="-5%" size={350} delay={2} />
            <ProgrammerAttribute icon={<IconBraces />} top="10%" right="15%" size={30} delay={1} />
            <ProgrammerAttribute icon={<IconTerminal2 />} bottom="20%" left="10%" size={26} type="twinkle" delay={2} />
            <ProgrammerAttribute icon={<IconCode />} top="30%" left="5%" size={24} delay={0.5} />
            <ProgrammerAttribute icon={<IconSparkles />} top="50%" right="5%" size={20} type="twinkle" />
            <ProgrammerAttribute icon={<IconPlus />} bottom="10%" right="10%" size={18} delay={3} />
            <ProgrammerAttribute icon={<IconStar />} top="15%" left="20%" size={22} type="twinkle" />
            <ProgrammerAttribute icon={<IconHeart />} bottom="30%" right="20%" size={18} type="twinkle" delay={2} />

            <Container size="lg">
              <ScrollReveal>
                <SectionTitle
                  label="FITUR UNGGULAN"
                  title={<>Satu platform untuk membangun skill <span style={{ color: '#12b886', fontSize: '0.85em' }}>developer-mu</span></>}
                  description="Semua yang kamu butuhkan untuk belajar koding secara terstruktur and interaktif."
                />
              </ScrollReveal>

              <Grid mt={50} gutter={30}>
                {/* Grid content - staggered for a 'cute' pop-in effect */}
                {[
                  { icon: <IconCode size={28} />, title: "Code Editor", description: "Latihan langsung di browser. Jalankan kode, lihat hasil, and pahami konsep dengan praktis." },
                  { icon: <IconMessageCircle size={28} />, title: "Chatbot", description: "Asisten AI siap bantu 24/7 menjelaskan materi, memberi contoh, and mereview kode." },
                  { icon: <IconChartLine size={28} />, title: "Progress Belajar", description: "Pantau progres and streak. Dapatkan rekomendasi materi sesuai kemampuan." },
                  { icon: <IconSparkles size={28} />, title: "Materi Menarik", description: "Materi ringkas, visual, and berbasis proyek agar kamu terus termotivasi." }
                ].map((feat, i) => (
                  <Grid.Col key={i} span={{ base: 12, sm: 6, md: 6, lg: 3 }}>
                    <ScrollReveal delay={i * 0.15} animation="fadeInUp">
                      <FeatureCard {...feat} />
                    </ScrollReveal>
                  </Grid.Col>
                ))}
              </Grid>
            </Container>
          </Box>

          <SectionDivider color="#edf2ff" flip />

          {/* RESOURCES */}
          <Box component="section" py={100} style={{
            position: 'relative',
            overflow: 'hidden',
            background: "linear-gradient(180deg, #edf2ff 0%, #ffffff 100%)",
            zIndex: 1
          }}>
            <BackgroundDecor density={25} color="#4c6ef5" />
            <BlurredBlob color="#4c6ef5" top="10%" right="-5%" size={400} delay={1} />
            <ProgrammerAttribute icon={<IconPlayerPlay />} top="20%" left="5%" size={28} delay={3} />
            <ProgrammerAttribute icon={<IconBook2 />} bottom="15%" right="10%" size={32} type="twinkle" />
            <ProgrammerAttribute icon={<IconBraces />} top="40%" left="12%" size={22} delay={1.5} />
            <ProgrammerAttribute icon={<IconTerminal2 />} bottom="30%" left="8%" size={20} type="twinkle" />
            <ProgrammerAttribute icon={<IconSparkles />} top="15%" right="20%" size={26} type="twinkle" delay={0.8} />
            <ProgrammerAttribute icon={<IconStar />} bottom="10%" left="25%" size={24} type="twinkle" />

            <Container size="lg">
              <ScrollReveal>
                <SectionTitle
                  label="KONTEN PEMBELAJARAN"
                  title={<>Belajar lengkap: dari teori <br /> hingga <span style={{ color: '#12b886', fontSize: '0.9em' }}>praktik nyata</span></>}
                  description="Rangkaian materi yang saling terhubung agar pemahamanmu solid and aplikatif."
                />
              </ScrollReveal>

              <Grid mt={50} gutter={30}>
                {/* Staggered resources reveal */}
                {[
                  { icon: <IconBook2 size={28} />, title: "Materials", description: "Materi tersusun rapi dari dasar hingga lanjutan, lengkap dengan contoh kode." },
                  { icon: <IconQuestionMark size={28} />, title: "Quiz", description: "Uji pemahaman dengan kuis adaptif yang memberi umpan balik instan." },
                  { icon: <IconPlayerPlay size={28} />, title: "Video", description: "Visualisasi konsep rumit jadi mudah dipahami dengan video singkat." },
                  { icon: <IconTerminal2 size={28} />, title: "Coding Task", description: "Tantangan praktik nyata untuk menguji kemampuanmu membangun solusi." }
                ].map((res, i) => (
                  <Grid.Col key={i} span={{ base: 12, sm: 6, md: 6, lg: 3 }}>
                    <ScrollReveal delay={i * 0.15} animation="scale">
                      <FeatureCard {...res} />
                    </ScrollReveal>
                  </Grid.Col>
                ))}
              </Grid>
            </Container>
          </Box>

          <SectionDivider color="#f8fafc" />

          {/* STAKEHOLDER SECTION */}
          <Box component="section" py={80} style={{
            background: "linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)",
            position: 'relative',
            zIndex: 1
          }}>
            <Container size="lg">
              <Stack align="center" gap="xl">
                <ScrollReveal>
                  <Stack align="center" gap="xs">
                    <Badge
                      variant="light"
                      color="teal"
                      size="md"
                      radius="xl"
                      style={{
                        backgroundColor: 'rgba(18, 184, 134, 0.08)',
                        color: '#12b886',
                        fontSize: '9px',
                        fontWeight: 800,
                        padding: '8px 12px',
                        letterSpacing: '0.5px'
                      }}
                    >
                      KOLABORASI
                    </Badge>
                    <Title order={2} ta="center" mt="sm" style={{ color: '#1e293b', fontWeight: 700, fontSize: '1.5rem' }}>
                      Initiated by BRIN
                    </Title>
                    <Box style={{ display: "flex", justifyContent: "center", alignItems: "center", padding: "20px" }}>
                      <Image
                        src="/logo/stakeholder/logo-brin.png"
                        alt="BRIN Logo"
                        fit="contain"
                        h={120}
                        style={{ transition: "transform 0.3s ease", cursor: "pointer" }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = "scale(1.1)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = "scale(1)";
                        }}
                      />
                    </Box>
                  </Stack>
                </ScrollReveal>

                <Divider w="100%" />

                <ScrollReveal delay={0.2}>
                  <Stack align="center" gap="md" w="100%">
                    <Text c="gray.6" ta="center" size="sm" fw={600} style={{ letterSpacing: '0.2px' }}>
                      Co-developed by UIN Sunan Kalijaga Yogyakarta, Telkom University, <br /> Universitas Pendidikan Indonesia (UPI), dan STIKOM Yos Sudarso Purwokerto
                    </Text>

                    <Grid gutter="xl" justify="center" align="center" w="100%" maw={900}>
                      {[
                        { src: "/logo/stakeholder/logo-uin.png", alt: "UIN Sunan Kalijaga Yogyakarta Logo", scale: 1 },
                        { src: "/logo/stakeholder/logo-telkom.png", alt: "Telkom University Logo", scale: 1 },
                        { src: "/logo/stakeholder/logo-upi.png", alt: "UPI Logo", scale: 1 },
                        { src: "/logo/stakeholder/logo-stikom.png", alt: "STIKOM Yos Sudarso Purwokerto Logo", scale: 1.4 } // Scale disesuaikan
                      ].map((logo, i) => (
                        <Grid.Col key={i} span={{ base: 12, xs: 6, sm: 3, md: 3 }}>
                          <Box style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "120px" }}>
                            <Image
                              src={logo.src}
                              alt={logo.alt}
                              fit="contain"
                              h={110}
                              style={{
                                transition: "transform 0.3s ease",
                                cursor: "pointer",
                                transform: `scale(${logo.scale})`
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.transform = `scale(${logo.scale * 1.1})`; }}
                              onMouseLeave={(e) => { e.currentTarget.style.transform = `scale(${logo.scale})`; }}
                            />
                          </Box>
                        </Grid.Col>
                      ))}
                    </Grid>
                  </Stack>
                </ScrollReveal>
              </Stack>
            </Container>
          </Box>

          <SectionDivider color="#fff9db" flip />

          {/* FINAL CTA */}
          <Box component="section" py={120} style={{
            position: 'relative',
            overflow: 'hidden',
            background: "linear-gradient(180deg, #fff9db 0%, #ffffff 100%)",
            zIndex: 1
          }}>
            <BackgroundDecor density={20} color="#fab005" />
            <BlurredBlob color="#fab005" top="-10%" left="10%" size={300} delay={3} />
            <ProgrammerAttribute icon={<IconSparkles />} top="10%" left="20%" size={24} type="twinkle" />
            <ProgrammerAttribute icon={<IconPlus />} bottom="20%" right="15%" size={20} type="twinkle" delay={1.5} />
            <ProgrammerAttribute icon={<IconCode />} top="30%" right="5%" size={22} delay={2} />
            <ProgrammerAttribute icon={<IconBraces />} bottom="35%" left="5%" size={26} delay={4} />
            <ProgrammerAttribute icon={<IconTerminal2 />} top="50%" left="8%" size={18} type="twinkle" />
            <ProgrammerAttribute icon={<IconHeart />} bottom="15%" left="15%" size={20} type="twinkle" />

            <Container size="lg">
              <ScrollReveal animation="scale">
                <Card
                  radius="32px"
                  p={40}
                  withBorder
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.7)',
                    borderColor: 'rgba(18, 184, 134, 0.12)',
                    boxShadow: '0 20px 40px rgba(0,0,0,0.02)',
                    backgroundImage: `radial-gradient(#12b88611 1.5px, transparent 1.5px)`,
                    backgroundSize: '30px 30px',
                    minHeight: '200px',
                    display: 'flex',
                    alignItems: 'center',
                    overflow: 'hidden',
                    position: 'relative'
                  }}
                >
                  {/* Full Card Rocket Animation */}
                  <Box
                    className="orbit-rocket"
                    style={{
                      color: '#12b886',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 100,
                      height: 100,
                      filter: 'blur(0.5px)'
                    }}
                  >
                    <IconRocket size={50} style={{ filter: 'drop-shadow(0 0 15px rgba(18, 184, 134, 0.5))' }} />
                  </Box>
                  <Grid gutter="xl" align="center">
                    <Grid.Col span={{ base: 12, md: 7 }} style={{ position: 'relative', zIndex: 2 }}>
                      <Group gap={20} wrap="nowrap">
                        <Stack gap={2}>
                          <Title order={2} style={{ fontSize: '1.3rem', fontWeight: 700, color: '#1e293b' }}>
                            Siap naik level jadi developer andal?
                          </Title>
                          <Text c="gray.6" fw={500} size="sm">
                            Mulai sekarang, ikuti materi interaktif, and lihat progresmu setiap hari.
                          </Text>
                        </Stack>
                      </Group>
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, md: 5 }}>
                      <Group justify="flex-end" gap="md">
                        <Button
                          size="md"
                          radius="md"
                          component={Link}
                          href="/auth/register"
                          leftSection={<IconLogin size={18} />}
                          style={{
                            backgroundColor: '#12b886',
                            padding: '0 24px',
                            fontSize: '14px',
                            fontWeight: 700
                          }}
                        >
                          Daftar Sekarang
                        </Button>
                        <Button
                          size="md"
                          radius="md"
                          variant="light"
                          color="teal"
                          component={Link}
                          href="/auth/login"
                          style={{
                            backgroundColor: 'rgba(18, 184, 134, 0.08)',
                            color: '#12b886',
                            padding: '0 24px',
                            fontSize: '14px',
                            fontWeight: 700
                          }}
                        >
                          Masuk
                        </Button>
                      </Group>
                    </Grid.Col>
                  </Grid>
                </Card>
              </ScrollReveal>
            </Container>
          </Box>
        </Box>

        {/* FOOTER */}
        <Box component="footer" py={60} style={{ borderTop: '1px solid #f1f5f9', position: 'relative', overflow: 'hidden' }}>
          <Box style={{ position: 'absolute', bottom: '20%', left: '2%', color: '#12b886', opacity: 0.4, pointerEvents: 'none' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          </Box>

          <Container size="lg">
            <Group justify="space-between" align="center" gap="xl">
              <Group gap="sm" align="center">
                <Image src="/logo/logosekti1.png" alt="SEKTI logo" width={190} height={57} style={{ cursor: "pointer", height: "42px", filter: "brightness(1.1) saturate(1.2)" }} />
              </Group>

              <Text size="sm" c="gray.5" fw={500}>
                © 2026 SEKTI – Sistem Edukasi Koding Interaktif
              </Text>

              <Group gap="xl">
                <Divider orientation="vertical" h={20} />
                <Anchor component={Link} href="#fitur" c="gray.6" size="sm" fw={600}>Fitur</Anchor>
                <Anchor component={Link} href="#" c="gray.6" size="sm" fw={600}>Kebijakan</Anchor>
                <Anchor component={Link} href="#" c="gray.6" size="sm" fw={600}>Kontak</Anchor>
              </Group>
            </Group>
          </Container>
        </Box>
      </Box>
    </MantineProvider>
  );
}
