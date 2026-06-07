// FeedbackProgressItem.jsx
import { Avatar, Group, Stack, Text, Paper, ActionIcon, Tooltip, Badge, Modal, Image, Box } from "@mantine/core";
import { IconPhoto, IconCircleDashed, IconCircleCheckFilled, IconQuote } from "@tabler/icons-react";
import { useDisclosure } from "@mantine/hooks";

export default function FeedbackProgressItem({ data }) {
  const { student, status, note, screenshotUrl, submittedAt } = data;
  const [modalOpened, { open: openModal, close: closeModal }] = useDisclosure(false);

  const isCompleted = status === "COMPLETED";

  const submittedDate = submittedAt
    ? new Date(submittedAt).toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <>
      <Paper
        radius="lg"
        p="lg"
        style={{
          background: isCompleted ? "linear-gradient(135deg, rgba(18, 184, 134, 0.04) 0%, rgba(255, 255, 255, 0.9) 100%)" : "linear-gradient(135deg, rgba(134, 142, 150, 0.04) 0%, rgba(255, 255, 255, 0.9) 100%)",
          border: isCompleted ? "1.5px solid rgba(18, 184, 134, 0.15)" : "1.5px solid rgba(134, 142, 150, 0.15)",
          boxShadow: isCompleted ? "0 4px 20px -4px rgba(18, 184, 134, 0.12)" : "0 4px 16px -4px rgba(134, 142, 150, 0.08)",
          transition: "all 0.3s ease",
          position: "relative",
          overflow: "hidden",
          opacity: isCompleted ? 1 : 0.7,
        }}
      >
        {/* Decorative corner accent */}
        <Box
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            width: "120px",
            height: "120px",
            background: isCompleted ? "radial-gradient(circle at top right, rgba(18, 184, 134, 0.08) 0%, transparent 70%)" : "radial-gradient(circle at top right, rgba(134, 142, 150, 0.06) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        <Stack gap="md" style={{ position: "relative" }}>
          {/* Header Section */}
          <Group justify="space-between" wrap="nowrap" align="flex-start">
            {/* Left Side: Student Info */}
            <Group gap="md" style={{ flex: 1, minWidth: 0 }}>
              <Avatar
                name={student.name}
                color="initials"
                radius="xl"
                size={48}
                styles={{
                  root: {
                    boxShadow: isCompleted ? "0 4px 12px -2px rgba(18, 184, 134, 0.2)" : "0 4px 12px -2px rgba(134, 142, 150, 0.15)",
                    border: isCompleted ? "2px solid rgba(18, 184, 134, 0.2)" : "2px solid rgba(134, 142, 150, 0.15)",
                  },
                }}
              />

              <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
                <Text
                  size="md"
                  fw={600}
                  c="dark.8"
                  style={{
                    letterSpacing: "-0.01em",
                    lineHeight: 1.3,
                  }}
                  truncate
                >
                  {student.name || "Unknown User"}
                </Text>
                <Group gap={8}>
                  <Text size="xs" c="dark.5" fw={500}>
                    {student.nim}
                  </Text>
                  <Text size="xs" c="dark.4">
                    •
                  </Text>
                  <Badge
                    variant="dot"
                    size="sm"
                    color={isCompleted ? "teal" : "gray"}
                    styles={{
                      root: {
                        textTransform: "none",
                        fontWeight: 500,
                      },
                    }}
                  >
                    {student.kelas}
                  </Badge>
                </Group>
              </Stack>
            </Group>

            {/* Right Side: Actions & Status */}
            <Group gap="sm" wrap="nowrap">
              {/* === PERUBAHAN DI SINI: Tombol Screenshot menjadi ikon === */}
              {isCompleted && screenshotUrl && (
                <Tooltip label="Lihat Screenshot" withArrow position="top">
                  <ActionIcon
                    variant="light"
                    color="gray"
                    size={32}
                    radius="md"
                    onClick={openModal}
                    // Beri sedikit margin agar tidak terlalu mepet dengan badge
                    style={{ alignSelf: "flex-start", marginTop: 1 }}
                  >
                    <IconPhoto size={18} />
                  </ActionIcon>
                </Tooltip>
              )}

              {/* Status Badge & Date */}
              <Stack gap={4} align="flex-end">
                <Badge
                  size="lg"
                  variant="light"
                  color={isCompleted ? "teal" : "gray"}
                  leftSection={isCompleted ? <IconCircleCheckFilled size={16} /> : <IconCircleDashed size={16} />}
                  styles={{
                    root: {
                      paddingLeft: 12,
                      paddingRight: 14,
                      height: 32,
                      border: isCompleted ? "1px solid rgba(18, 184, 134, 0.2)" : "1px solid rgba(134, 142, 150, 0.2)",
                    },
                    label: {
                      fontWeight: 600,
                    },
                  }}
                >
                  {isCompleted ? "Sudah Mengisi" : "Belum Mengisi"}
                </Badge>

                {submittedDate && (
                  <Text size="xs" c="dimmed" fw={500}>
                    {submittedDate}
                  </Text>
                )}
              </Stack>
            </Group>
          </Group>

          {/* Content Section - Hanya tampil jika sudah selesai */}
          {isCompleted && note && (
            <Stack gap="sm" mt={4}>
              {/* Divider */}
              <Box
                style={{
                  height: "1px",
                  background: "linear-gradient(90deg, rgba(18, 184, 134, 0.1) 0%, rgba(18, 184, 134, 0.05) 50%, transparent 100%)",
                  marginBottom: 4,
                }}
              />

              {/* Note/Quote */}
              <Paper
                p="md"
                radius="md"
                style={{
                  backgroundColor: "rgba(18, 184, 134, 0.04)",
                  border: "1px solid rgba(18, 184, 134, 0.1)",
                  position: "relative",
                }}
              >
                <Group gap="sm" align="flex-start">
                  <IconQuote
                    size={20}
                    style={{
                      color: "rgba(18, 184, 134, 0.6)",
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  />
                  <Text
                    size="sm"
                    c="dark.6"
                    style={{
                      fontStyle: "italic",
                      lineHeight: 1.6,
                      flex: 1,
                    }}
                  >
                    {note}
                  </Text>
                </Group>
              </Paper>
            </Stack>
          )}
          {/* === BAGIAN INI DIHAPUS === */}
          {/* Blok "Screenshot Preview" yang lama sudah tidak ada lagi */}
        </Stack>
      </Paper>

      {/* Modal for Screenshot (Tidak ada perubahan di sini) */}
      {screenshotUrl && (
        <Modal
          opened={modalOpened}
          onClose={closeModal}
          title={
            <Group gap="sm">
              <IconPhoto size={20} style={{ color: "var(--mantine-color-teal-6)" }} />
              <Text fw={600}>Screenshot - {student.name}</Text>
            </Group>
          }
          size="xl"
          centered
          radius="lg"
          styles={{
            header: {
              backgroundColor: "rgba(18, 184, 134, 0.04)",
              borderBottom: "1px solid rgba(18, 184, 134, 0.1)",
            },
            body: {
              padding: "xl",
            },
          }}
        >
          <Image
            src={screenshotUrl}
            alt={`Screenshot feedback ${student.name}`}
            radius="md"
            fit="contain"
            mah={600}
            style={{
              border: "1px solid rgba(18, 184, 134, 0.1)",
              backgroundColor: "rgba(255, 255, 255, 0.5)",
            }}
          />
        </Modal>
      )}
    </>
  );
}
