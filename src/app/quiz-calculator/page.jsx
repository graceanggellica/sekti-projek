"use client";

import React, { useState, useEffect, useMemo } from "react";
import { 
  MantineProvider, Container, Title, Text, Card, Grid, 
  Group, Box, Badge, Divider, Stack, ThemeIcon, 
  Table, TextInput, NumberInput, Paper, Progress, 
  SimpleGrid, Loader, ActionIcon
} from "@mantine/core";
import { 
  IconCalculator, IconChartBar, IconTrophy, 
  IconFileSpreadsheet, IconBolt, IconTarget, 
  IconRefresh, IconTrendingUp, IconBulb
} from "@tabler/icons-react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, BarChart, Bar, Legend
} from "recharts";


// --- REUSABLE COMPONENTS ---

function GlassCard({ children, title, icon, color = "teal", ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      style={{ height: '100%' }}
    >
      <Paper 
        withBorder 
        p="xl" 
        radius="lg" 
        shadow="sm"
        style={{ 
          height: '100%',
          background: "rgba(255, 255, 255, 0.8)",
          backdropFilter: "blur(10px)",
          border: "1px solid rgba(255, 255, 255, 0.3)",
        }}
        {...props}
      >
        <Group mb="lg" justify="space-between">
          <Group>
            <ThemeIcon size={44} radius="md" variant="light" color={color}>
              {icon}
            </ThemeIcon>
            <Title order={3} size="h4">{title}</Title>
          </Group>
        </Group>
        {children}
      </Paper>
    </motion.div>
  );
}

function ExcelHeader({ label }) {
  return (
    <Table.Th style={{ 
      backgroundColor: "#f1f3f5", 
      textAlign: 'center', 
      border: '1px solid #dee2e6',
      color: '#495057',
      fontSize: '11px',
      fontWeight: 800,
      padding: '4px'
    }}>
      {label}
    </Table.Th>
  );
}

function ExcelCell({ children, bg, fw, c, ta = "center", size = "sm" }) {
  return (
    <Table.Td style={{ 
      backgroundColor: bg, 
      border: '1px solid #dee2e6',
      textAlign: ta,
      padding: '8px',
      fontWeight: fw,
      color: c,
      fontSize: size === 'sm' ? '13px' : '15px'
    }}>
      {children}
    </Table.Td>
  );
}

// --- MAIN PAGE ---

export default function GamificationCalculator() {
  // 1. Quiz Calculator State
  const [quizData, setQuizData] = useState({
    totalQuestions: 10,
    correctAnswers: 8,
    speedBonus: 5,
    participation: 5
  });

  // 2. Coding Calculator State
  const [codingData, setCodingData] = useState({
    baseScore: 90,
    consistency: 10,
    speedBonus: 5,
    retryEffort: 5
  });

  // 3. Behaviour Stats State
  const [behaviourData, setBehaviourData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // 4. Calculations
  const quizScores = useMemo(() => {
    const score = quizData.totalQuestions > 0 
      ? Math.round((quizData.correctAnswers / quizData.totalQuestions) * 100) 
      : 0;
    const bonus = quizData.speedBonus + quizData.participation;
    return { score, bonus, total: score + bonus };
  }, [quizData]);

  const codingScores = useMemo(() => {
    const bonus = codingData.consistency + codingData.speedBonus + codingData.retryEffort;
    return { score: codingData.baseScore, bonus, total: codingData.baseScore + bonus };
  }, [codingData]);

  const kognitif = useMemo(() => (quizScores.score + codingScores.score) / 2, [quizScores, codingScores]);
  const keaktifan = useMemo(() => quizScores.bonus + codingScores.bonus, [quizScores, codingScores]);
  
  const totalXP = useMemo(() => Math.round((kognitif * 0.8) + (keaktifan * 0.2)), [kognitif, keaktifan]);

  const level = Math.floor(totalXP / 50) + 1;
  const progressToNext = (totalXP % 50) / 50 * 100;
  const xpNeeded = 50 - (totalXP % 50);

  // 5. Fetch Real Behaviour Data
  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch("/api/me/behaviour");
        const data = await res.json();
        if (data.stats) setBehaviourData(data);
      } catch (err) {
        console.error("Failed to fetch behaviour data", err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchStats();
  }, []);

  return (
    <MantineProvider
      theme={{
        defaultRadius: "lg",
        primaryColor: "teal",
      }}
    >
      <Box style={{ 
        minHeight: '100vh',
        background: "linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)",
        paddingBottom: '60px'
      }}>
        {/* HERO SECTION */}
        <Box py={60} style={{ 
          background: "radial-gradient(1200px 500px at 80% -10%, color-mix(in oklab, #12b886 30%, transparent), transparent), radial-gradient(900px 400px at -10% 10%, color-mix(in oklab, #228be6 24%, transparent), transparent)",
          borderBottom: "1px solid rgba(0,0,0,0.05)"
        }}>
          <Container size="lg">
            <Group justify="space-between" align="flex-end">
              <Box>
                <Badge variant="filled" color="teal" size="lg" mb="sm">GAMIFICATION ENGINE</Badge>
                <Title order={1} style={{ fontSize: '2.5rem', fontWeight: 900 }}>Master Scoring Tool</Title>
                <Text c="dimmed" size="lg" maw={600} mt="xs">
                  Hitung skor kuis, bonus koding, dan analisis pola perilaku belajar Anda menggunakan formula <b>Weighted XP (80/20)</b>.
                </Text>
              </Box>
              
              <Group gap="md">
                <Paper withBorder p="md" radius="lg" bg="white">
                   <Stack gap={2} align="center">
                      <Text size="xs" fw={700} c="dimmed" tt="uppercase">Praktik</Text>
                      <Text size="lg" fw={900} c="teal">{kognitif.toFixed(1)}</Text>
                   </Stack>
                </Paper>
                <Paper withBorder p="md" radius="lg" bg="white">
                   <Stack gap={2} align="center">
                      <Text size="xs" fw={700} c="dimmed" tt="uppercase">Quiz</Text>
                      <Text size="lg" fw={900} c="blue">{keaktifan}</Text>
                   </Stack>
                </Paper>

                <motion.div whileHover={{ scale: 1.05 }} transition={{ type: "spring", stiffness: 300 }}>
                  <Paper withBorder p="lg" radius="xl" style={{ 
                    background: "white", 
                    boxShadow: "0 10px 25px rgba(0,0,0,0.05)",
                    width: '280px',
                    border: '2px solid var(--mantine-color-blue-4)'
                  }}>
                    <Group justify="space-between" mb={4}>
                      <Text fw={800} size="sm" tt="uppercase" c="blue">Final Master XP</Text>
                      <Badge color="blue" variant="filled">LV {level}</Badge>
                    </Group>
                    <Title order={2} ta="center" mb="xs">{totalXP} XP</Title>
                    <Progress value={progressToNext} color="blue" size="md" radius="xl" animated />
                    <Text size="xs" ta="center" mt={8} c="dimmed" fw={600}>
                      {xpNeeded} XP lagi untuk Level {level + 1}
                    </Text>
                  </Paper>
                </motion.div>
              </Group>
            </Group>
          </Container>
        </Box>

        <Container size="lg" mt={-40}>
          <Grid gutter="xl">
            {/* QUIZ CALCULATOR */}
            <Grid.Col span={{ base: 12, md: 6 }}>
              <GlassCard title="Quiz Calculator" icon={<IconFileSpreadsheet size={24} />} color="teal">
                <Text size="sm" c="dimmed" mb="md">Masukkan data kuis untuk menghitung skor akhir dan bonus gamifikasi.</Text>
                
                <Box style={{ overflow: 'hidden', borderRadius: '8px', border: '1px solid #dee2e6' }}>
                  <Table withColumnBorders withTableBorder={false} verticalSpacing="sm">
                    <Table.Thead bg="gray.0">
                      <Table.Tr>
                        <ExcelHeader label="#" />
                        <ExcelHeader label="PARAMETER" />
                        <ExcelHeader label="VALUE" />
                        <ExcelHeader label="NOTES" />
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      <Table.Tr>
                        <ExcelCell bg="#f8f9fa">1</ExcelCell>
                        <ExcelCell ta="left" fw={600}>Jumlah Soal</ExcelCell>
                        <ExcelCell>
                          <NumberInput 
                            size="xs" 
                            variant="unstyled" 
                            value={quizData.totalQuestions} 
                            onChange={(v) => setQuizData(d => ({...d, totalQuestions: v}))}
                            styles={{ input: { textAlign: 'center', fontWeight: 'bold' } }}
                          />
                        </ExcelCell>
                        <ExcelCell c="dimmed" size="xs">Basis pembagi</ExcelCell>
                      </Table.Tr>
                      <Table.Tr>
                        <ExcelCell bg="#f8f9fa">2</ExcelCell>
                        <ExcelCell ta="left" fw={600}>Jawaban Benar</ExcelCell>
                        <ExcelCell>
                          <NumberInput 
                            size="xs" 
                            variant="unstyled" 
                            value={quizData.correctAnswers} 
                            onChange={(v) => setQuizData(d => ({...d, correctAnswers: v}))}
                            styles={{ input: { textAlign: 'center', fontWeight: 'bold', color: '#12b886' } }}
                          />
                        </ExcelCell>
                        <ExcelCell c="dimmed" size="xs">Capped at total</ExcelCell>
                      </Table.Tr>
                      <Table.Tr>
                        <ExcelCell bg="#f8f9fa">3</ExcelCell>
                        <ExcelCell ta="left" fw={600}>Speed Bonus</ExcelCell>
                        <ExcelCell>
                          <NumberInput 
                            size="xs" 
                            variant="unstyled" 
                            max={5}
                            min={0}
                            value={quizData.speedBonus} 
                            onChange={(v) => setQuizData(d => ({...d, speedBonus: v}))}
                            styles={{ input: { textAlign: 'center', fontWeight: 'bold' } }}
                          />
                        </ExcelCell>
                        <ExcelCell c="dimmed" size="xs">Range 0 - 5</ExcelCell>
                      </Table.Tr>
                      <Table.Tr>
                        <ExcelCell bg="#f8f9fa">4</ExcelCell>
                        <ExcelCell ta="left" fw={600}>Participation</ExcelCell>
                        <ExcelCell>
                          <NumberInput 
                            size="xs" 
                            variant="unstyled" 
                            max={5}
                            min={0}
                            value={quizData.participation} 
                            onChange={(v) => setQuizData(d => ({...d, participation: v}))}
                            styles={{ input: { textAlign: 'center', fontWeight: 'bold' } }}
                          />
                        </ExcelCell>
                        <ExcelCell c="dimmed" size="xs">Range 0 - 5</ExcelCell>
                      </Table.Tr>
                      <Table.Tr bg="teal.0">
                        <ExcelCell colSpan={2} ta="right" fw={800}>TOTAL SCORE (XP)</ExcelCell>
                        <ExcelCell fw={900} size="md" c="teal">{quizScores.total}</ExcelCell>
                        <ExcelCell bg="teal.1" fw={700} c="teal.9">SUMMARY</ExcelCell>
                      </Table.Tr>
                    </Table.Tbody>
                  </Table>
                </Box>

                <Alert mt="md" icon={<IconBulb size={16} />} color="teal" variant="light" title="Formula Praktik (80%)">
                  <Text size="xs">Score = ({quizData.correctAnswers} / {quizData.totalQuestions}) * 100 = <b>{quizScores.score}</b></Text>
                  <Text size="xs">Bonus Quiz = {quizData.speedBonus} + {quizData.participation} = <b>{quizScores.bonus}</b></Text>
                </Alert>
              </GlassCard>
            </Grid.Col>

            {/* CODING CALCULATOR */}
            <Grid.Col span={{ base: 12, md: 6 }}>
              <GlassCard title="Coding Calculator" icon={<IconBolt size={24} />} color="blue">
                <Text size="sm" c="dimmed" mb="md">Hitung total nilai coding task beserta aspek gamifikasi konsistensi dan speed.</Text>
                
                <Box style={{ overflow: 'hidden', borderRadius: '8px', border: '1px solid #dee2e6' }}>
                  <Table withColumnBorders withTableBorder={false} verticalSpacing="sm">
                    <Table.Thead bg="gray.0">
                      <Table.Tr>
                        <ExcelHeader label="#" />
                        <ExcelHeader label="PARAMETER" />
                        <ExcelHeader label="VALUE" />
                        <ExcelHeader label="NOTES" />
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      <Table.Tr>
                        <ExcelCell bg="#f8f9fa">1</ExcelCell>
                        <ExcelCell ta="left" fw={600}>Total Score</ExcelCell>
                        <ExcelCell>
                          <NumberInput 
                            size="xs" 
                            variant="unstyled" 
                            max={100}
                            min={0}
                            value={codingData.baseScore} 
                            onChange={(v) => setCodingData(d => ({...d, baseScore: v}))}
                            styles={{ input: { textAlign: 'center', fontWeight: 'bold' } }}
                          />
                        </ExcelCell>
                        <ExcelCell c="dimmed" size="xs">Range 0 - 100</ExcelCell>
                      </Table.Tr>
                      <Table.Tr>
                        <ExcelCell bg="#f8f9fa">2</ExcelCell>
                        <ExcelCell ta="left" fw={600}>Consistency</ExcelCell>
                        <ExcelCell>
                          <NumberInput 
                            size="xs" 
                            variant="unstyled" 
                            max={10}
                            min={0}
                            value={codingData.consistency} 
                            onChange={(v) => setCodingData(d => ({...d, consistency: v}))}
                            styles={{ input: { textAlign: 'center', fontWeight: 'bold', color: '#228be6' } }}
                          />
                        </ExcelCell>
                        <ExcelCell c="dimmed" size="xs">Jml soal (Max 10)</ExcelCell>
                      </Table.Tr>
                      <Table.Tr>
                        <ExcelCell bg="#f8f9fa">3</ExcelCell>
                        <ExcelCell ta="left" fw={600}>Speed Bonus</ExcelCell>
                        <ExcelCell>
                          <NumberInput 
                            size="xs" 
                            variant="unstyled" 
                            max={5}
                            min={0}
                            value={codingData.speedBonus} 
                            onChange={(v) => setCodingData(d => ({...d, speedBonus: v}))}
                            styles={{ input: { textAlign: 'center', fontWeight: 'bold' } }}
                          />
                        </ExcelCell>
                        <ExcelCell c="dimmed" size="xs">On-time (Max 5)</ExcelCell>
                      </Table.Tr>
                      <Table.Tr>
                        <ExcelCell bg="#f8f9fa">4</ExcelCell>
                        <ExcelCell ta="left" fw={600}>Retry Effort</ExcelCell>
                        <ExcelCell>
                          <NumberInput 
                            size="xs" 
                            variant="unstyled" 
                            max={5}
                            min={0}
                            value={codingData.retryEffort} 
                            onChange={(v) => setCodingData(d => ({...d, retryEffort: v}))}
                            styles={{ input: { textAlign: 'center', fontWeight: 'bold' } }}
                          />
                        </ExcelCell>
                        <ExcelCell c="dimmed" size="xs">Effort (Max 5)</ExcelCell>
                      </Table.Tr>
                      <Table.Tr bg="blue.0">
                        <ExcelCell colSpan={2} ta="right" fw={800}>TOTAL SCORE (XP)</ExcelCell>
                        <ExcelCell fw={900} size="md" c="blue">{codingScores.total}</ExcelCell>
                        <ExcelCell bg="blue.1" fw={700} c="blue.9">SUMMARY</ExcelCell>
                      </Table.Tr>
                    </Table.Tbody>
                  </Table>
                </Box>

                <Alert mt="md" icon={<IconBolt size={16} />} color="blue" variant="light" title="Formula Quiz (20%)">
                  <Text size="xs">Bonus = {codingData.consistency} (Cons.) + {codingData.speedBonus} (Speed) + {codingData.retryEffort} (Retry) = <b>{codingScores.bonus}</b></Text>
                </Alert>
              </GlassCard>
            </Grid.Col>

            {/* BEHAVIOUR ANALYZER */}
            <Grid.Col span={12}>
              <GlassCard title="Behaviour Analyzer" icon={<IconChartBar size={24} />} color="violet">
                {isLoading ? (
                  <Group justify="center" p="xl"><Loader /></Group>
                ) : behaviourData ? (
                  <Grid gutter="xl">
                    <Grid.Col span={{ base: 12, md: 4 }}>
                      <Stack gap="md">
                        <Paper withBorder p="md" radius="md">
                          <Group>
                            <ThemeIcon color="orange" variant="light" size="lg">
                              <IconRefresh size={18} />
                            </ThemeIcon>
                            <Box>
                              <Text size="xs" c="dimmed" fw={700} tt="uppercase">Total Retry</Text>
                              <Text size="xl" fw={900}>{behaviourData.stats.total_retries}</Text>
                            </Box>
                          </Group>
                        </Paper>
                        <Paper withBorder p="md" radius="md">
                          <Group>
                            <ThemeIcon color="cyan" variant="light" size="lg">
                              <IconBolt size={18} />
                            </ThemeIcon>
                            <Box>
                              <Text size="xs" c="dimmed" fw={700} tt="uppercase">Avg Time/Task</Text>
                              <Text size="xl" fw={900}>{behaviourData.stats.avg_speed_sec}s</Text>
                            </Box>
                          </Group>
                        </Paper>
                        <Paper withBorder p="md" radius="md">
                          <Group>
                            <ThemeIcon color="red" variant="light" size="lg">
                              <IconTarget size={18} />
                            </ThemeIcon>
                            <Box>
                              <Text size="xs" c="dimmed" fw={700} tt="uppercase">Error Rate</Text>
                              <Text size="xl" fw={900}>{behaviourData.stats.error_rate}%</Text>
                            </Box>
                          </Group>
                        </Paper>
                      </Stack>
                    </Grid.Col>
                    
                    <Grid.Col span={{ base: 12, md: 8 }}>
                      <Box h={240} w="100%">
                        <Text size="sm" fw={700} mb="sm" align="center">Compile vs Error Trend (Last 10 Tasks)</Text>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={behaviourData.trend}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="date" fontSize={10} hide />
                            <YAxis fontSize={10} />
                            <Tooltip 
                              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                            />
                            <Legend />
                            <Bar dataKey="compiles" name="Compile" fill="#228be6" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="errors" name="Error" fill="#fa5252" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>
                    </Grid.Col>
                  </Grid>
                ) : (
                  <Paper withBorder p="xl" ta="center" radius="md" bg="gray.0">
                    <IconChartBar size={40} color="gray" opacity={0.5} />
                    <Text mt="md" fw={700}>Belum Ada Data</Text>
                    <Text size="sm" c="dimmed">Kerjakan tugas coding untuk melihat analisis perilaku belajar Anda.</Text>
                  </Paper>
                )}
              </GlassCard>
            </Grid.Col>
          </Grid>
        </Container>
      </Box>
    </MantineProvider>
  );
}

// Subordinate components
const Alert = ({ children, title, icon, color, variant, mt }) => (
  <Paper withBorder p="sm" radius="md" mt={mt} bg={variant === 'light' ? `${color}.0` : 'white'} style={{ borderLeft: `4px solid var(--mantine-color-${color}-filled)` }}>
    <Group gap="xs" mb={4}>
      {icon}
      <Text size="sm" fw={700} c={color}>{title}</Text>
    </Group>
    {children}
  </Paper>
);

const Code = ({ children }) => (
  <Text component="code" style={{ fontFamily: 'monospace', fontSize: '12px', background: '#f1f3f5', padding: '2px 4px', borderRadius: 4 }}>
    {children}
  </Text>
);
