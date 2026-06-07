"use client";

import { Box, Stack, Image, Title, Text, Container, Paper, Group } from "@mantine/core";
import Link from "next/link";

// Decorative SVG elements
function CrossIcon({ size = 14, color = "#12b886", opacity = 0.35, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ opacity, ...style }}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function PlusIcon({ size = 14, color = "#12b886", opacity = 0.35, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ opacity, ...style }}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function Dot({ size = 6, color = "#12b886", opacity = 0.3, style = {} }) {
  return (
    <Box style={{ width: size, height: size, borderRadius: "100%", backgroundColor: color, opacity, ...style }} />
  );
}

function DiamondIcon({ size = 10, color = "#12b886", opacity = 0.25, style = {} }) {
  return (
    <Box style={{ width: size, height: size, backgroundColor: color, opacity, transform: "rotate(45deg)", ...style }} />
  );
}

function DotGrid({ rows = 3, cols = 4, gap = 12, color = "#12b886", opacity = 0.15, style = {} }) {
  return (
    <Box style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${5}px)`, gap: `${gap}px`, ...style }}>
      {Array.from({ length: rows * cols }).map((_, i) => (
        <Box key={i} style={{ width: 5, height: 5, borderRadius: "100%", backgroundColor: color, opacity }} />
      ))}
    </Box>
  );
}

function DiagonalLines({ style = {} }) {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" style={{ opacity: 0.06, ...style }}>
      {Array.from({ length: 8 }).map((_, i) => (
        <line key={i} x1={i * 18} y1="0" x2={i * 18 + 60} y2="120" stroke="#12b886" strokeWidth="2" />
      ))}
    </svg>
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

function RealisticCloud({ width = 150, opacity = 0.8 }) {
  return (
    <svg width={width} viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg">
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

function Sparkle({ size = 10, color = "#a5f3fc", style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" style={style}>
      <path d="M10 0 L11.5 8.5 L20 10 L11.5 11.5 L10 20 L8.5 11.5 L0 10 L8.5 8.5 Z" fill={color} />
    </svg>
  );
}

function FloatingDevIcons() {
  return (
    <>
      {/* === BOHLAM BESAR — tengah atas === */}
      <Box style={{ position: "absolute", top: "4%", left: "50%", transform: "translateX(-50%)", zIndex: 3, animation: "floatBulb 5s ease-in-out infinite, blinkBulb 8s linear infinite", pointerEvents: "none", filter: "drop-shadow(0 6px 18px rgba(251,191,36,0.45))" }}>
        <svg width="52" height="58" viewBox="0 0 52 58" fill="none">
          <circle cx="26" cy="22" r="18" fill="#fde68a" stroke="#f59e0b" strokeWidth="2.5" />
          <path d="M18 22 Q18 30 22 34 L30 34 Q34 30 34 22" fill="#fbbf24" opacity="0.4" />
          <rect x="20" y="38" width="12" height="4" rx="2" fill="#d97706" />
          <rect x="21" y="43" width="10" height="3.5" rx="1.5" fill="#d97706" />
          <rect x="22" y="47" width="8" height="3" rx="1.5" fill="#b45309" />
          <line x1="26" y1="4" x2="26" y2="1" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="14" y1="8" x2="12" y2="6" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
          <line x1="38" y1="8" x2="40" y2="6" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
          <line x1="9" y1="22" x2="6" y2="22" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
          <line x1="43" y1="22" x2="46" y2="22" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </Box>

      {/* === CARD: CODE SNIPPET — pojok kiri atas === */}
      <Box style={{ position: "absolute", top: "18%", left: "7%", zIndex: 2, animation: "floatIcon1 6s ease-in-out infinite 0.3s", pointerEvents: "none" }}>
        <div style={{ background: "linear-gradient(135deg, #ccfbf1, #a7f3d0)", borderRadius: "14px", padding: "10px 12px", boxShadow: "0 4px 16px rgba(16,185,129,0.18)", backdropFilter: "blur(8px)" }}>
          <svg width="52" height="38" viewBox="0 0 52 38" fill="none">
            <rect x="0" y="4" width="36" height="5" rx="2.5" fill="#0d9488" opacity="0.8" />
            <rect x="0" y="13" width="28" height="5" rx="2.5" fill="#6ee7b7" opacity="0.9" />
            <rect x="8" y="22" width="32" height="5" rx="2.5" fill="#0d9488" opacity="0.6" />
            <rect x="4" y="31" width="24" height="5" rx="2.5" fill="#6ee7b7" opacity="0.7" />
          </svg>
        </div>
      </Box>

      {/* === CARD: AI — pojok kanan atas === */}
      <Box style={{ position: "absolute", top: "8%", right: "7%", zIndex: 2, animation: "floatIcon2 5.5s ease-in-out infinite 0.8s", pointerEvents: "none" }}>
        <div style={{ background: "linear-gradient(135deg, #ede9fe, #ddd6fe)", borderRadius: "14px", padding: "12px 16px", boxShadow: "0 4px 16px rgba(139,92,246,0.2)", backdropFilter: "blur(8px)" }}>
          <svg width="38" height="30" viewBox="0 0 38 30" fill="none">
            <text x="2" y="24" fontFamily="monospace" fontSize="22" fontWeight="800" fill="#7c3aed">AI</text>
          </svg>
        </div>
      </Box>

      {/* === CARD: {} BRACKET — kiri tengah === */}
      <Box style={{ position: "absolute", top: "46%", left: "7%", zIndex: 2, animation: "floatIcon3 7s ease-in-out infinite 1.2s", pointerEvents: "none" }}>
        <div style={{ background: "linear-gradient(135deg, #fef3c7, #fde68a)", borderRadius: "14px", padding: "12px 14px", boxShadow: "0 4px 16px rgba(245,158,11,0.2)", backdropFilter: "blur(8px)" }}>
          <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
            <text x="2" y="27" fontFamily="monospace" fontSize="24" fontWeight="800" fill="#d97706">&#123;&#125;</text>
          </svg>
        </div>
      </Box>

      {/* === CARD: </> — kanan tengah === */}
      <Box style={{ position: "absolute", top: "44%", right: "7%", zIndex: 2, animation: "floatIcon1 6.5s ease-in-out infinite 0.5s", pointerEvents: "none" }}>
        <div style={{ background: "linear-gradient(135deg, #ede9fe, #c4b5fd)", borderRadius: "14px", padding: "12px 14px", boxShadow: "0 4px 16px rgba(139,92,246,0.22)", backdropFilter: "blur(8px)" }}>
          <svg width="44" height="30" viewBox="0 0 44 30" fill="none">
            <text x="0" y="24" fontFamily="monospace" fontSize="20" fontWeight="800" fill="#7c3aed">&lt;/&gt;</text>
          </svg>
        </div>
      </Box>

      {/* === CARD: Terminal — pojok kanan bawah === */}
      <Box style={{ position: "absolute", bottom: "10%", right: "7%", zIndex: 2, animation: "floatIcon2 6s ease-in-out infinite 1.5s", pointerEvents: "none" }}>
        <div style={{ background: "linear-gradient(135deg, #ccfbf1, #6ee7b7)", borderRadius: "14px", padding: "10px 12px", boxShadow: "0 4px 16px rgba(16,185,129,0.2)", backdropFilter: "blur(8px)" }}>
          <svg width="52" height="40" viewBox="0 0 52 40" fill="none">
            <rect x="0" y="0" width="52" height="40" rx="8" fill="#0f172a" opacity="0.85" />
            <circle cx="8" cy="8" r="3" fill="#ef4444" opacity="0.9" />
            <circle cx="18" cy="8" r="3" fill="#fbbf24" opacity="0.9" />
            <circle cx="28" cy="8" r="3" fill="#22c55e" opacity="0.9" />
            <rect x="6" y="18" width="20" height="3" rx="1.5" fill="#4ade80" opacity="0.8" />
            <rect x="6" y="25" width="30" height="3" rx="1.5" fill="#86efac" opacity="0.6" />
            <rect x="6" y="32" width="14" height="3" rx="1.5" fill="#4ade80" opacity="0.7" />
          </svg>
        </div>
      </Box>

      {/* === CARD: Kode bawah kiri === */}
      <Box style={{ position: "absolute", bottom: "12%", left: "7%", zIndex: 2, animation: "floatIcon3 6.8s ease-in-out infinite 0.7s", pointerEvents: "none" }}>
        <div style={{ background: "linear-gradient(135deg, #fce7f3, #fbcfe8)", borderRadius: "14px", padding: "10px 14px", boxShadow: "0 4px 16px rgba(236,72,153,0.18)", backdropFilter: "blur(8px)" }}>
          <svg width="36" height="28" viewBox="0 0 36 28" fill="none">
            <text x="0" y="22" fontFamily="monospace" fontSize="18" fontWeight="800" fill="#db2777">fn()</text>
          </svg>
        </div>
      </Box>

      {/* === SPARKLE STARS — tersebar di tepi, jauh dari tengah === */}
      <Box style={{ position: "absolute", top: "3%", left: "8%", animation: "floatIcon1 4s ease-in-out infinite 0s", pointerEvents: "none" }}><Sparkle size={12} color="#fbbf24" /></Box>
      <Box style={{ position: "absolute", top: "3%", right: "8%", animation: "floatIcon2 5s ease-in-out infinite 0.4s", pointerEvents: "none" }}><Sparkle size={10} color="#a5f3fc" /></Box>
      <Box style={{ position: "absolute", top: "30%", left: "5%", animation: "floatIcon3 6s ease-in-out infinite 0.8s", pointerEvents: "none" }}><Sparkle size={8} color="#c4b5fd" /></Box>
      <Box style={{ position: "absolute", top: "28%", right: "5%", animation: "floatIcon1 4.5s ease-in-out infinite 1s", pointerEvents: "none" }}><Sparkle size={11} color="#fbbf24" /></Box>
      <Box style={{ position: "absolute", top: "62%", left: "6%", animation: "floatIcon2 5.5s ease-in-out infinite 0.6s", pointerEvents: "none" }}><Sparkle size={9} color="#6ee7b7" /></Box>
      <Box style={{ position: "absolute", top: "65%", right: "5%", animation: "floatIcon3 6.5s ease-in-out infinite 1.3s", pointerEvents: "none" }}><Sparkle size={10} color="#c4b5fd" /></Box>
      <Box style={{ position: "absolute", bottom: "24%", left: "4%", animation: "floatIcon1 5s ease-in-out infinite 0.2s", pointerEvents: "none" }}><Sparkle size={8} color="#fbbf24" /></Box>
      <Box style={{ position: "absolute", bottom: "5%", left: "10%", animation: "floatIcon2 4.5s ease-in-out infinite 0.9s", pointerEvents: "none" }}><Sparkle size={12} color="#a5f3fc" /></Box>
      <Box style={{ position: "absolute", bottom: "4%", right: "10%", animation: "floatIcon3 5s ease-in-out infinite 0.5s", pointerEvents: "none" }}><Sparkle size={9} color="#fde68a" /></Box>
    </>
  );
}

export function LoginPageClient({ children }) {
  return (
    <>
      <Box
        style={{
          minHeight: "100vh",
          display: "flex",
          background: "linear-gradient(135deg, #bae6fd 0%, #99f6e4 50%, #bbf7d0 100%)",
          position: "relative",
          overflow: "hidden",
          fontFamily: "var(--font-outfit), sans-serif",
        }}
      >
        {/* Left Side - Branding */}
        <Box
          className="login-branding"
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            padding: "40px",
            position: "relative",
            overflow: "hidden",
          }}
          visibleFrom="md"
        >
          {/* Decorative elements - left side */}
          <style dangerouslySetInnerHTML={{
            __html: `
            @keyframes floatSlow {
              0%, 100% { transform: translateY(0) rotate(0deg); }
              50% { transform: translateY(-8px) rotate(5deg); }
            }
            @keyframes floatMedium {
              0%, 100% { transform: translateY(0) rotate(0deg); }
              50% { transform: translateY(-6px) rotate(-3deg); }
            }
            @keyframes pulseDot {
              0%, 100% { transform: scale(1); opacity: 0.2; }
              50% { transform: scale(1.4); opacity: 0.4; }
            }
            @keyframes spinSlow {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
            @keyframes driftHorizontal {
              0%, 100% { transform: translateX(0); }
              50% { transform: translateX(6px); }
            }
            .deco-float-slow { animation: floatSlow 5s ease-in-out infinite; }
            .deco-float-medium { animation: floatMedium 3.5s ease-in-out infinite; }
            .deco-pulse { animation: pulseDot 3s ease-in-out infinite; }
            .deco-spin { animation: spinSlow 12s linear infinite; }
            .deco-drift { animation: driftHorizontal 4s ease-in-out infinite; }
            @keyframes swayGrass {
              0%, 100% { transform: rotate(0deg); }
              50% { transform: rotate(5deg); }
            }
            @keyframes driftCloud1 {
              0%, 100% { transform: translateX(0) translateY(0); }
              50% { transform: translateX(30px) translateY(-5px); }
            }
            @keyframes driftCloud2 {
              0%, 100% { transform: translateX(0) translateY(0); }
              50% { transform: translateX(-40px) translateY(8px); }
            }
            @keyframes driftCloud3 {
              0%, 100% { transform: translateX(0) translateY(0); }
              50% { transform: translateX(25px) translateY(10px); }
            }
            @keyframes driftCloud4 {
              0%, 100% { transform: translateX(0) translateY(0); }
              50% { transform: translateX(-20px) translateY(-10px); }
            }
            @keyframes floatIcon1 {
              0%, 100% { transform: translateY(0px) rotate(0deg); }
              50% { transform: translateY(-8px) rotate(3deg); }
            }
            @keyframes floatIcon2 {
              0%, 100% { transform: translateY(0px) rotate(0deg); }
              50% { transform: translateY(-6px) rotate(-3deg); }
            }
            @keyframes floatIcon3 {
              0%, 100% { transform: translateY(0px) scale(1); }
              50% { transform: translateY(-10px) scale(1.05); }
            }
            @keyframes floatBulb {
              0%, 100% { transform: translateX(-50%) translateY(0px) scale(1); }
              50%       { transform: translateX(-50%) translateY(-10px) scale(1.04); }
            }
            @keyframes blinkBulb {
              0%,  68%              { opacity: 1; }
              70%                   { opacity: 0.04; }
              72%                   { opacity: 0.85; }
              74%                   { opacity: 0.04; }
              76%, 100%             { opacity: 1; }
            }
          `}} />

          <LeftSideLandscape />
          <LeftSideClouds />
          <Stack align="center" gap="md" style={{ position: "relative", zIndex: 10, marginTop: "-150px" }}>
            <Link href="/" style={{ textDecoration: "none", cursor: "pointer" }}>
              <Image
                src="/logo/logosekti1.png"
                alt="SEKTI Logo"
                w={350}
                fit="contain"
                className="logo-animate"
                style={{ cursor: "pointer", filter: "brightness(1.1) saturate(1.2)" }}
              />
            </Link>
            <Stack align="center" gap="md">
              <Title order={1} size="h1" ta="center" c="teal.8" className="title-animate" style={{ fontWeight: 800, fontFamily: "var(--font-outfit), sans-serif" }}>
                Selamat Datang di SEKTI
              </Title>
              <Text size="lg" ta="center" c="teal.7" maw={500} className="subtitle-animate" style={{ fontWeight: 600, lineHeight: 1.4, fontFamily: "var(--font-outfit), sans-serif" }}>
                Sistem Edukasi Koding dengan Teknologi Interaktif
              </Text>
              <Text size="md" ta="center" c="gray.7" maw={450} className="desc-animate" style={{ opacity: 0.9, fontWeight: 500, fontFamily: "var(--font-outfit), sans-serif" }}>
                Platform pembelajaran pemrograman yang dilengkapi dengan{" "}
                <span style={{ color: "#0f766e", fontWeight: 700, fontFamily: "var(--font-outfit), sans-serif" }}>AI Assistant</span>,{" "}
                <span style={{ color: "#0f766e", fontWeight: 700, fontFamily: "var(--font-outfit), sans-serif" }}>Code Editor</span>, dan{" "}
                <span style={{ color: "#0f766e", fontWeight: 700, fontFamily: "var(--font-outfit), sans-serif" }}>Progress Tracking</span>
              </Text>
            </Stack>
          </Stack>


        </Box>

        {/* Right Side - Login Form */}
        <Box
          className="login-form-side"
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "40px 20px",
            background: "rgba(255, 255, 255, 0.4)",
            backdropFilter: "blur(30px)",
            borderLeft: "1px solid rgba(16, 185, 129, 0.1)",
            position: "relative",
            overflow: "hidden",
            zIndex: 2,
            boxShadow: "-10px 0 50px rgba(0, 0, 0, 0.02)",
            fontFamily: "var(--font-outfit), sans-serif",
          }}
        >
          <FloatingDevIcons />
          <Container size={440} w="100%" style={{ position: "relative", zIndex: 3 }}>
            <Stack gap="xl">
              {/* Logo untuk mobile */}
              <Box hiddenFrom="md" style={{ textAlign: "center" }} className="mobile-logo">
                <Image src="/logo/logosekti1.png" alt="SEKTI Logo" w={250} mx="auto" fit="contain" style={{ filter: "brightness(1.1) saturate(1.2)" }} />
              </Box>

              {/* Header */}
              <Stack gap="xs" className="header-animate">
                <Title order={2} ta="center" fw={700} c="dark.8" style={{ fontFamily: "var(--font-outfit), sans-serif" }}>
                  Masuk ke Akun Anda
                </Title>
                <Text c="dimmed" ta="center" size="sm" style={{ fontFamily: "var(--font-outfit), sans-serif" }}>
                  Silakan login untuk melanjutkan pembelajaran
                </Text>
              </Stack>

              {/* Form */}
              <Paper
                withBorder
                shadow="md"
                p={30}
                radius="md"
                className="form-animate form-hover"
                style={{ border: "1.5px solid rgba(16, 184, 134, 0.15)" }}
              >
                {children}
              </Paper>

              {/* Back to Home */}
              <Group justify="center" className="footer-animate">
                <Link href="/" style={{ textDecoration: "none" }}>
                  <Text
                    size="md"
                    c="dimmed"
                    fw={700}
                    className="link-hover"
                    style={{ cursor: "pointer", letterSpacing: "0.3px", fontFamily: "var(--font-outfit), sans-serif" }}
                  >
                    ← Kembali ke Beranda
                  </Text>
                </Link>
              </Group>
            </Stack>
          </Container>
        </Box>
      </Box>

      {/* Global Styles */}
      <style jsx global>{`
        @keyframes slideInLeft {
          from {
            opacity: 0;
            transform: translateX(-50px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(50px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeInScale {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .login-branding {
          animation: slideInLeft 0.6s ease-out;
        }

        .login-form-side {
          animation: slideInRight 0.6s ease-out;
        }

        .logo-animate {
          animation: fadeInScale 0.8s ease-out;
        }

        .title-animate {
          animation: fadeInUp 0.8s ease-out 0.2s both;
        }

        .subtitle-animate {
          animation: fadeInUp 0.8s ease-out 0.3s both;
        }

        .desc-animate {
          animation: fadeInUp 0.8s ease-out 0.4s both;
        }

        .mascot-animate {
          animation: fadeInUp 1s ease-out 0.5s both;
        }

        .mobile-logo {
          animation: fadeInScale 0.6s ease-out;
        }

        .header-animate {
          animation: fadeInUp 0.6s ease-out 0.1s both;
        }

        .form-animate {
          animation: fadeInUp 0.6s ease-out 0.2s both;
        }

        .footer-animate {
          animation: fadeIn 0.6s ease-out 0.3s both;
        }

        .form-hover {
          transition: box-shadow 0.3s ease, transform 0.3s ease;
        }

        .form-hover:hover {
          box-shadow: 0 20px 40px rgba(18, 184, 134, 0.18) !important;
          transform: translateY(-4px);
        }

        .link-hover {
          transition: color 0.2s ease;
        }

        .link-hover:hover {
          color: #12b886 !important;
        }
      `}</style>
    </>
  );
}
