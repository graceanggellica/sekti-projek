"use client";

import { useEffect, useState, useMemo } from "react";
import { 
  Container, Grid, Paper, Title, Text, Button, Textarea, 
  Stack, Group, Badge, Alert, ScrollArea, Table, Box,
  Breadcrumbs, Anchor, Loader, Divider
} from "@mantine/core";
import { 
  IconPlayerPlay, IconSend, IconChevronLeft, 
  IconCircleCheck, IconCircleX, IconAlertCircle,
  IconTerminal2, IconInfoCircle, IconTable
} from "@tabler/icons-react";
import { useParams, useRouter } from "next/navigation";
import { useXapiTracking } from "@/hooks/useXapiTracking";
import { useUser } from "@/hooks/useUser";
import CelebrationEffect from "@/components/ui/CelebrationEffect";

// ─── FEATURE FLAGS ───────────────────────────────────────────────────────────
// Set ke `true` untuk menampilkan kembali tabel auto scoring & XP di task coding
const ENABLE_AUTOSCORING = false;
const ENABLE_GAMIFICATION = false;
// ─────────────────────────────────────────────────────────────────────────────

export default function CodeRunnerPage() {
  const { week, questionId } = useParams();
  const weekKey = Array.isArray(week) ? week[0] : week;
  const qId = Array.isArray(questionId) ? questionId[0] : questionId;
  const router = useRouter();
  const { user } = useUser();
  const { isReady, trackPageView, trackInteraction } = useXapiTracking();

  // State
  const [question, setQuestion] = useState(null);
  const [code, setCode] = useState("");
  const [results, setResults] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);
  
  // Behaviour Metrics
  const [metrics, setMetrics] = useState({
    error_count: 0
  });
  const [showCelebration, setShowCelebration] = useState(false);
  const startTime = useMemo(() => Date.now(), []);

  // Fetch data
  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/codingTasks?week=${encodeURIComponent(weekKey)}`);
        if (!res.ok) throw new Error("Gagal memuat detail soal.");
        
        const data = await res.json();
        const found = data.questions?.find(q => q.id === qId);
        if (found) {
          setQuestion(found);
          setCode(found.submission?.code_content || found.starter_code || "// Ketik kode Anda di sini\n\nfunction main(input) {\n  // Implementasi solusi\n  return input;\n}");
        } else {
          throw new Error("Soal tidak ditemukan.");
        }
      } catch (err) {
        console.error(err);
        setSubmitStatus({ error: err.message });
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [weekKey, qId]);

  // Track page view
  useEffect(() => {
    if (isReady && question) {
      trackPageView(`CodeRunner: ${question.title}`, window.location.href);
    }
  }, [isReady, question]);

  const handleRunCode = async () => {
    if (!question) return;
    setIsRunning(true);
    setResults(null);
    setMetrics(prev => ({ ...prev, compile_count: prev.compile_count + 1 }));
    if (isReady) trackInteraction(`coderunner#run-btn-${qId}`, `Run Code: ${question.title}`);

    try {
      const res = await fetch("/api/codingTasks/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code,
          test_cases: question.test_cases || []
        }),
      });
      
      const data = await res.json();
      setResults(data);
      if (data.error || (data.details && data.details.some(d => !d.passed))) {
        setMetrics(prev => ({ ...prev, error_count: prev.error_count + 1 }));
      }
    } catch (err) {
      setResults({ error: "Gagal mengeksekusi kode." });
      setMetrics(prev => ({ ...prev, error_count: prev.error_count + 1 }));
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!question) return;
    setIsSubmitting(true);
    setSubmitStatus(null);
    setMetrics(prev => ({ ...prev, retry_count: prev.retry_count + 1 }));
    if (isReady) trackInteraction(`coderunner#submit-btn-${qId}`, `Submit Code: ${question.title}`);

    try {
      // Create or get project automatically
      const projectsRes = await fetch("/api/workspaceProjects?scope=own");
      const projectsData = await projectsRes.json();
      let project = projectsData.projects?.find(p => p.title.includes("Coding Tasks"));
      
      let projectId;
      if (!project) {
        const createRes = await fetch("/api/workspaceProjects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: "My Coding Tasks",
            description: "Automated project for coding task submissions."
          })
        });
        const newProject = await createRes.json();
        projectId = newProject.id;
      } else {
        projectId = project.id;
      }

      const res = await fetch("/api/codingTasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question_id: qId,
          project_id: projectId,
          code_content: code,
          compile_count: metrics.compile_count,
          retry_count: metrics.retry_count + 1, // Current submit is also a retry if it's not the first successful one
          error_count: metrics.error_count,
          time_spent_sec: Math.floor((Date.now() - startTime) / 1000)
        }),
      });

      const resData = await res.json();
      
      const xpEarned = resData.gamification?.record?.total_xp_earned || 0;
      const currentLevel = resData.gamification?.userGamification?.level || 1;

      setSubmitStatus({ 
        // ENABLE_GAMIFICATION = false → XP & level info disembunyikan dari pesan
        success: ENABLE_GAMIFICATION
          ? `Jawaban berhasil dikirim! Anda mendapatkan +${xpEarned} XP. (Level saat ini: ${currentLevel})`
          : `Jawaban berhasil dikirim!`
      });
      setShowCelebration(true);
      
      setTimeout(() => router.push(`/auth/dashboard/course/week/${weekKey}/task`), 3000);
    } catch (err) {
      setSubmitStatus({ error: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <Container py="xl"><Center h={400}><Loader size="xl" /></Center></Container>;
  if (!question) return <Container py="xl"><Alert color="red">Soal tidak ditemukan.</Alert></Container>;

  return (
    <Container size="xl" py="md" fluid h="calc(100vh - 80px)" style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Header & Breadcrumbs */}
      <Box mb="md">
        <Breadcrumbs mb="xs" visibleFrom="sm">
          <Anchor onClick={() => router.push(`/auth/dashboard/course/week/${weekKey}/task`)} size="sm">
            <Group gap={4}><IconChevronLeft size={14} /> Kembali ke Daftar Tugas</Group>
          </Anchor>
          <Text size="sm" c="dark.5">Week {weekKey}</Text>
          <Text size="sm" fw={800} c="dark.9">{question.title}</Text>
        </Breadcrumbs>
          <Group justify="space-between" align="center">
            <Title order={3}>{question.title}</Title>
            <Group gap="xs">
               <Badge color="blue" variant="light">{question.difficulty || 'MEDIUM'}</Badge>
               {/* ENABLE_AUTOSCORING = false → badge skor disembunyikan */}
               {ENABLE_AUTOSCORING && question.submission && question.submission.grade !== null && (
                 <Badge color="green" variant="filled">Scored: {question.submission.grade}/10</Badge>
               )}
            </Group>
          </Group>
      </Box>

      {/* Main Split Layout */}
      <Grid gutter="md" grow style={{ flex: 1, overflow: 'hidden' }}>
        {/* LEFT PANEL: Editor & Description */}
        <Grid.Col span={{ base: 12, md: 6 }} h="100%" style={{ display: 'flex', flexDirection: 'column' }}>
          <Paper withBorder p="md" h="100%" radius="md" style={{ display: 'flex', flexDirection: 'column' }}>
            <ScrollArea flex={1} mb="md">
              <Stack gap="md">
                <Box>
                  <Text fw={900} size="sm" mb={4} c="dark.9">Deskripsi Soal</Text>
                  <Text size="sm" style={{ whiteSpace: "pre-line" }} c="dark.9" fw={500}>
                    {question.instructions}
                  </Text>
                </Box>

                {question.test_cases?.length > 0 && (
                  <Box>
                    <Text fw={900} size="sm" mb={8} c="dark.9">Contoh Input & Output</Text>
                    <Table withTableBorder withColumnBorders size="xs">
                      <Table.Thead bg="gray.2">
                        <Table.Tr>
                          <Table.Th>Input</Table.Th>
                          <Table.Th>Expected Output</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {question.test_cases.slice(0, 2).map((tc, idx) => (
                          <Table.Tr key={idx}>
                            <Table.Td><Code size="xs" variant="transparent">{JSON.stringify(tc.input)}</Code></Table.Td>
                            <Table.Td><Code size="xs" variant="transparent">{JSON.stringify(tc.expectedOutput)}</Code></Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  </Box>
                )}
              </Stack>
            </ScrollArea>

            <Divider mb="md" />

            <Box flex={1} style={{ display: 'flex', flexDirection: 'column' }}>
              <Text fw={700} size="sm" mb={8} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <IconTerminal2 size={16} /> Code Editor
              </Text>
              <Textarea
                value={code}
                onChange={(e) => setCode(e.currentTarget.value)}
                placeholder="// Ketik kode Anda di sini..."
                minRows={12}
                styles={{
                  input: {
                    fontFamily: 'monospace',
                    fontSize: '13px',
                    backgroundColor: '#1e1e1e',
                    color: '#d4d4d4',
                    border: 'none',
                    lineHeight: '1.6',
                    flex: 1
                  }
                }}
                style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
                wrapperProps={{ style: { flex: 1, display: 'flex', flexDirection: 'column' } }}
              />
            </Box>

            <Group mt="md" justify="space-between">
              <Button 
                variant="light" 
                color="blue" 
                leftSection={<IconPlayerPlay size={16} />}
                onClick={handleRunCode}
                loading={isRunning}
              >
                Run Code
              </Button>
              <Button 
                color="teal" 
                leftSection={<IconSend size={16} />}
                onClick={handleSubmit}
                loading={isSubmitting}
                disabled={!results && !question.submission}
              >
                Submit Answer
              </Button>
            </Group>
            
            {submitStatus?.success && <Alert color="teal" mt="sm" variant="light" children={submitStatus.success} />}
            {submitStatus?.error && <Alert color="red" mt="sm" variant="light" children={submitStatus.error} />}
          </Paper>
        </Grid.Col>

        {/* RIGHT PANEL: Results Panel */}
        <Grid.Col span={{ base: 12, md: 6 }} h="100%">
          <Paper withBorder p="md" h="100%" radius="md" bg="gray.1" style={{ display: 'flex', flexDirection: 'column' }}>
            <ScrollArea flex={1}>
              {/* ENABLE_AUTOSCORING = false → tabel penilaian Excel disembunyikan */}
              {ENABLE_AUTOSCORING && results && (
                <Box mb="xl">
                  <Table withTableBorder withColumnBorders size="xs" bg="white">
                    <Table.Thead bg="#92d050">
                      <Table.Tr>
                        <Table.Th colSpan={5} style={{ textAlign: 'center', color: 'black', fontWeight: 900 }}>
                          PENALAIAN CODING TASK (PER SOAL)
                        </Table.Th>
                      </Table.Tr>
                      <Table.Tr bg="#c6efce">
                        <Table.Th c="dark.9">Komponen Penilaian</Table.Th>
                        <Table.Th c="dark.9">Deskripsi</Table.Th>
                        <Table.Th c="dark.9">Metode</Table.Th>
                        <Table.Th c="dark.9">Target</Table.Th>
                        <Table.Th c="dark.9">Skor</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      <Table.Tr>
                        <Table.Td fw={800} c="dark.9">Correctness</Table.Td>
                        <Table.Td c="dark.9">Kesesuaian output</Table.Td>
                        <Table.Td c="dark.9">Test case</Table.Td>
                        <Table.Td c="dark.9">5</Table.Td>
                        <Table.Td fw={900} c="blue">{results.score_correctness}</Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td fw={800} c="dark.9">Logic</Table.Td>
                        <Table.Td c="dark.9">Kesesuaian logika</Table.Td>
                        <Table.Td c="dark.9">Similarity</Table.Td>
                        <Table.Td c="dark.9">3</Table.Td>
                        <Table.Td fw={900} c="blue">{results.score_logic}</Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td fw={800} c="dark.9">Structure</Table.Td>
                        <Table.Td c="dark.9">Kerapihan kode</Table.Td>
                        <Table.Td c="dark.9">Static analysis</Table.Td>
                        <Table.Td c="dark.9">2</Table.Td>
                        <Table.Td fw={900} c="blue">{results.score_structure}</Table.Td>
                      </Table.Tr>
                      <Table.Tr bg="blue.1">
                        <Table.Td colSpan={3} fw={900} c="dark.9" style={{ textAlign: 'right' }}>TOTAL SKOR</Table.Td>
                        <Table.Td fw={900}>10</Table.Td>
                        <Table.Td fw={900} c="blue" style={{ fontSize: '1.2rem' }}>{results.total_score}</Table.Td>
                      </Table.Tr>
                    </Table.Tbody>
                  </Table>
                  {results.feedback && (
                    <Alert icon={<IconInfoCircle size={16} />} title="Evaluator Comment" mt="sm" color="blue">
                      {results.feedback}
                    </Alert>
                  )}
                </Box>
              )}{/* end ENABLE_AUTOSCORING */}

              {!results && !isRunning && (
                <Box ta="center" py={100} c="dimmed">
                  <IconTable size={48} stroke={1.2} style={{ opacity: 0.5, marginBottom: 12 }} />
                  <Text size="sm">Jalankan kode Anda untuk melihat penilaian Excel detail.</Text>
                </Box>
              )}

              {isRunning && (
                <Box ta="center" py={100}>
                  <Loader size="md" />
                  <Text size="sm" mt="md" c="dimmed">Menganalisis kode dan output...</Text>
                </Box>
              )}

              {results && (
                <Stack gap="xs" mt="md">
                  <Text fw={900} size="xs" c="dark.9" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <IconTerminal2 size={14} /> TEST CASE DETAILS
                  </Text>
                  {results.details?.map((detail, idx) => (
                    <Paper key={idx} withBorder p="sm" radius="md" bg="white">
                      <Group justify="space-between" mb={8} wrap="nowrap">
                        <Group gap="xs">
                          {detail.passed ? <IconCircleCheck size={18} color="green" /> : <IconCircleX size={18} color="red" />}
                          <Text size="xs" fw={700}>Test Case {idx + 1}</Text>
                        </Group>
                        <Badge size="xs" color={detail.passed ? "green" : "red"} variant="light">
                          {detail.passed ? "Passed" : "Failed"}
                        </Badge>
                      </Group>
                      
                      <Box bg="gray.1" p="xs" style={{ borderRadius: 6 }}>
                        <Grid grow gutter={4}>
                          <Grid.Col span={6}>
                            <Text size="10px" c="dark.9" fw={900}>INPUT</Text>
                            <Code block size="xs" style={{ background: 'none', color: 'black' }}>{JSON.stringify(detail.input)}</Code>
                          </Grid.Col>
                          <Grid.Col span={6}>
                            <Text size="10px" c="dark.9" fw={900}>EXPECTED</Text>
                            <Code block size="xs" style={{ background: 'none', color: 'black' }}>{JSON.stringify(detail.expected)}</Code>
                          </Grid.Col>
                        </Grid>
                        
                        <Divider my={6} variant="dashed" />
                        
                        <Box>
                           <Text size="10px" c={detail.passed ? "teal" : "red"} fw={700}>{detail.error ? "ERROR" : "RESULT"}</Text>
                           <Code block size="xs" color={detail.passed ? "teal" : "red"} style={{ background: 'none' }}>
                             {detail.error ? detail.error : JSON.stringify(detail.actual)}
                           </Code>
                        </Box>
                      </Box>
                    </Paper>
                  ))}
                </Stack>
              )}
            </ScrollArea>
          </Paper>
        </Grid.Col>
      </Grid>
      
      <CelebrationEffect 
        visible={showCelebration}
        title="Hebat! 🚀"
        message="Tugas Koding Berhasil Diselesaikan!"
        onComplete={() => setShowCelebration(false)}
      />
    </Container>
  );
}

// Subordinate components to avoid undefined errors
const Code = ({ children, block, size, variant, style, color }) => (
  <Text 
    component={block ? "pre" : "code"} 
    size={size || "sm"} 
    c={color}
    style={{ 
      fontFamily: 'monospace', 
      backgroundColor: variant === 'transparent' ? 'transparent' : '#f1f3f5',
      padding: block ? '4px 0' : '2px 4px',
      borderRadius: 4,
      margin: 0,
       whiteSpace: block ? 'pre-wrap' : 'nowrap',
       wordBreak: block ? 'break-all' : 'normal',
      ...style 
    }}
  >
    {children}
  </Text>
);

const Center = ({ children, h }) => (
  <Box style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: h || 'auto' }}>
    {children}
  </Box>
);
