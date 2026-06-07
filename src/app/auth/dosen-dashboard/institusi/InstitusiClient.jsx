"use client";

import { 
  Box, 
  Button, 
  Card, 
  Group, 
  Stack, 
  Text, 
  Title, 
  Grid,
  Badge,
  ActionIcon,
  Table,
  ThemeIcon,
  Paper,
  Tooltip,
  Divider,
  Collapse,
  Modal,
  ScrollArea,
  TextInput,
  Select
} from "@mantine/core";
import { 
  IconBuildingCommunity, 
  IconUsersGroup, 
  IconUser, 
  IconPlus, 
  IconTrash, 
  IconBuilding,
  IconChevronDown,
  IconChevronUp,
  IconEye
} from "@tabler/icons-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";

export default function InstitusiClient({ initialInstitutions, stats }) {
  const router = useRouter();
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [instModalOpen, setInstModalOpen] = useState(false);
  const [grupModalOpen, setGrupModalOpen] = useState(false);
  
  const [newInstName, setNewInstName] = useState("");
  const [newGrupData, setNewGrupData] = useState({ instId: "", name: "", code: "" });
  
  const [loadingInst, setLoadingInst] = useState(false);
  const [loadingGrup, setLoadingGrup] = useState(false);

  const [openedInst, setOpenedInst] = useState(
    initialInstitutions.reduce((acc, inst) => ({ ...acc, [inst.id]: true }), {})
  );

  const toggleInst = (id) => {
    setOpenedInst((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleOpenGrupModal = (instId = "") => {
    setNewGrupData({ instId: instId.toString(), name: "", code: "" });
    setGrupModalOpen(true);
  };

  const handleCreateInstitusi = async () => {
    if (!newInstName.trim()) return toast.error("Nama institusi harus diisi");
    setLoadingInst(true);
    try {
      const res = await fetch("/api/institutions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newInstName.trim() }),
      });
      if (!res.ok) throw new Error(await res.text());
      toast.success("Institusi berhasil ditambahkan!");
      setInstModalOpen(false);
      setNewInstName("");
      router.refresh();
    } catch (error) {
      toast.error("Gagal menambahkan institusi: " + error.message);
    } finally {
      setLoadingInst(false);
    }
  };

  const handleCreateGrup = async () => {
    if (!newGrupData.instId || !newGrupData.name.trim() || !newGrupData.code.trim()) {
      return toast.error("Semua kolom harus diisi");
    }
    setLoadingGrup(true);
    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          institution_id: newGrupData.instId, 
          name: newGrupData.name.trim(), 
          invite_code: newGrupData.code.trim() 
        }),
      });
      if (!res.ok) {
        if (res.status === 409) throw new Error("Kode invitation sudah dipakai");
        throw new Error(await res.text());
      }
      toast.success("Grup berhasil ditambahkan!");
      setGrupModalOpen(false);
      setNewGrupData({ instId: "", name: "", code: "" });
      router.refresh();
    } catch (error) {
      toast.error("Gagal menambahkan grup: " + error.message);
    } finally {
      setLoadingGrup(false);
    }
  };

  const StatCard = ({ icon: Icon, title, value, color }) => (
    <Paper withBorder p="md" radius="md" shadow="sm">
      <Group wrap="nowrap" align="flex-start">
        <ThemeIcon size={40} radius="md" variant="light" color={color}>
          <Icon size={22} stroke={1.5} />
        </ThemeIcon>
        <div>
          <Text c="dimmed" size="xs" tt="uppercase" fw={700}>
            {title}
          </Text>
          <Text fw={700} size="xl">
            {value}
          </Text>
        </div>
      </Group>
    </Paper>
  );

  return (
    <Box>
      <Title order={2} mb="xl" style={{ color: "var(--mantine-color-teal-9)" }}>
        Dashboard Institusi & Grup
      </Title>

      {/* Summary Cards */}
      <Grid mb="xl">
        <Grid.Col span={{ base: 12, sm: 4 }}>
          <StatCard 
            icon={IconBuildingCommunity} 
            title="Total Institusi" 
            value={stats.totalInstitusi} 
            color="teal" 
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 4 }}>
          <StatCard 
            icon={IconUsersGroup} 
            title="Total Grup" 
            value={stats.totalGrup} 
            color="cyan" 
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 4 }}>
          <StatCard 
            icon={IconUser} 
            title="Total User" 
            value={stats.totalUser} 
            color="blue" 
          />
        </Grid.Col>
      </Grid>

      {/* Header section */}
      <Group justify="space-between" align="center" mb="md">
        <Title order={3} fw={700} c="dark.7">
          Data Institusi & Grup
        </Title>
        <Group gap="sm">
          <Button 
            leftSection={<IconPlus size={16} />} 
            variant="outline" 
            color="teal"
            radius="md"
            onClick={() => setInstModalOpen(true)}
          >
            Institusi
          </Button>
          <Button 
            leftSection={<IconPlus size={16} />} 
            color="teal"
            radius="md"
            onClick={() => handleOpenGrupModal("")}
          >
            Grup
          </Button>
        </Group>
      </Group>

      {/* List Institusi */}
      <Stack gap="md">
        {initialInstitutions.length === 0 && (
          <Paper withBorder p="xl" ta="center" radius="md">
            <Text c="dimmed">Belum ada data institusi.</Text>
          </Paper>
        )}

        {initialInstitutions.map((inst) => (
          <Paper key={inst.id} withBorder radius="md" shadow="xs" style={{ overflow: "hidden" }}>
            {/* Institution Header */}
            <Group 
              justify="space-between" 
              p="md" 
              bg={openedInst[inst.id] ? "teal.0" : "transparent"}
              style={{ cursor: "pointer", transition: "background 0.2s" }}
              onClick={() => toggleInst(inst.id)}
            >
              <Group gap="sm">
                <ThemeIcon variant="transparent" color="teal.7">
                  <IconBuilding size={22} stroke={1.5} />
                </ThemeIcon>
                <Text fw={700} size="lg" tt="uppercase" c="dark.8">
                  {inst.name}
                </Text>
                <Badge color="teal" variant="light" size="lg" radius="xl">
                  {inst.groups.length} grup
                </Badge>
              </Group>

              <Group gap="sm" onClick={(e) => e.stopPropagation()}>
                <ActionIcon color="red" variant="subtle" title="Hapus Institusi">
                  <IconTrash size={18} />
                </ActionIcon>
                <ActionIcon color="teal" variant="subtle" onClick={() => toggleInst(inst.id)}>
                  {openedInst[inst.id] ? <IconChevronUp size={20} /> : <IconChevronDown size={20} />}
                </ActionIcon>
              </Group>
            </Group>

            <Collapse in={openedInst[inst.id]}>
              <Divider color="gray.2" />
              <Box p="md">
                {inst.groups.length > 0 ? (
                  <Table verticalSpacing="sm" horizontalSpacing="md">
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Nama grup</Table.Th>
                        <Table.Th>Kode invitation</Table.Th>
                        <Table.Th>User</Table.Th>
                        <Table.Th style={{ width: 60 }}></Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {inst.groups.map((grup) => (
                        <Table.Tr key={grup.id}>
                          <Table.Td>
                            <Group gap="xs">
                              <IconUsersGroup size={18} color="var(--mantine-color-gray-6)" />
                              <Text fw={600} size="sm">{grup.name}</Text>
                            </Group>
                          </Table.Td>
                          <Table.Td>
                            <Badge color="cyan" variant="outline" size="md" style={{ textTransform: "none", letterSpacing: "1px" }}>
                              {grup.invite_code}
                            </Badge>
                          </Table.Td>
                          <Table.Td>
                            <Text size="sm">{grup._count?.users || 0} orang</Text>
                          </Table.Td>
                          <Table.Td>
                            <Group gap="xs" justify="flex-end" wrap="nowrap">
                              <ActionIcon 
                                color="teal" 
                                variant="subtle" 
                                size="sm" 
                                title="Lihat User"
                                onClick={() => setSelectedGroup(grup)}
                              >
                                <IconEye size={16} />
                              </ActionIcon>
                              <ActionIcon color="red" variant="subtle" size="sm" title="Hapus Grup">
                                <IconTrash size={16} />
                              </ActionIcon>
                            </Group>
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                ) : (
                  <Group p="md" justify="flex-start" gap="md">
                    <Text size="sm" c="dimmed">Belum ada grup.</Text>
                    <Button 
                      leftSection={<IconPlus size={16} />} 
                      variant="light" 
                      color="teal" 
                      size="sm"
                      radius="md"
                      onClick={() => handleOpenGrupModal(inst.id)}
                    >
                      Tambah grup
                    </Button>
                  </Group>
                )}
              </Box>
            </Collapse>
          </Paper>
        ))}
      </Stack>

      {/* Modal Daftar User */}
      <Modal 
        opened={!!selectedGroup} 
        onClose={() => setSelectedGroup(null)} 
        title={
          <Group gap="xs">
            <IconUsersGroup size={20} color="var(--mantine-color-teal-7)" />
            <Text fw={700}>Daftar User - {selectedGroup?.name}</Text>
          </Group>
        }
        size="xl"
        centered
      >
        <ScrollArea h={600} offsetScrollbars>
          {selectedGroup?.users?.length > 0 ? (
            <Table verticalSpacing="sm" striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Nama</Table.Th>
                  <Table.Th>Email</Table.Th>
                  <Table.Th>Role</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {selectedGroup.users.map((user) => (
                  <Table.Tr key={user.id}>
                    <Table.Td fw={500}>{user.name}</Table.Td>
                    <Table.Td c="dimmed" size="sm">{user.email}</Table.Td>
                    <Table.Td>
                      <Badge 
                        color={user.role === "MAHASISWA" ? "teal" : user.role === "DOSEN" ? "blue" : "orange"} 
                        variant="light" 
                        size="sm"
                      >
                        {user.role}
                      </Badge>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          ) : (
            <Paper p="xl" ta="center" bg="gray.0" radius="md">
              <Text c="dimmed">Belum ada user di grup ini.</Text>
            </Paper>
          )}
        </ScrollArea>
      </Modal>

      {/* Modal Tambah Institusi */}
      <Modal 
        opened={instModalOpen} 
        onClose={() => setInstModalOpen(false)} 
        title={
          <Group gap="xs">
            <IconBuildingCommunity size={20} color="var(--mantine-color-teal-7)" />
            <Text fw={700}>Tambah institusi</Text>
          </Group>
        }
        centered
      >
        <TextInput 
          label="Nama institusi" 
          placeholder="contoh: Universitas X" 
          value={newInstName}
          onChange={(e) => setNewInstName(e.currentTarget.value)}
          mb="xl"
          data-autofocus
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={() => setInstModalOpen(false)} radius="md" disabled={loadingInst}>Batal</Button>
          <Button color="teal" radius="md" loading={loadingInst} onClick={handleCreateInstitusi}>Simpan</Button>
        </Group>
      </Modal>

      {/* Modal Tambah Grup */}
      <Modal 
        opened={grupModalOpen} 
        onClose={() => setGrupModalOpen(false)} 
        title={
          <Group gap="xs">
            <IconUsersGroup size={20} color="var(--mantine-color-teal-7)" />
            <Text fw={700}>Tambah grup</Text>
          </Group>
        }
        centered
      >
        <Stack gap="md" mb="xl">
          <Select 
            label="Institusi" 
            placeholder="Pilih institusi" 
            data={initialInstitutions.map(inst => ({ value: inst.id.toString(), label: inst.name }))}
            value={newGrupData.instId}
            onChange={(val) => setNewGrupData(prev => ({ ...prev, instId: val }))}
          />
          <TextInput 
            label="Nama grup" 
            placeholder="contoh: Kelas A" 
            value={newGrupData.name}
            onChange={(e) => {
              const val = e.currentTarget.value;
              setNewGrupData(prev => ({ ...prev, name: val }));
            }}
          />
          <TextInput 
            label="Kode invitation" 
            placeholder="contoh: SEKTI-A-2025" 
            value={newGrupData.code}
            onChange={(e) => {
              const val = e.currentTarget.value;
              setNewGrupData(prev => ({ ...prev, code: val }));
            }}
          />
        </Stack>
        <Group justify="flex-end">
          <Button variant="default" onClick={() => setGrupModalOpen(false)} radius="md" disabled={loadingGrup}>Batal</Button>
          <Button color="teal" radius="md" loading={loadingGrup} onClick={handleCreateGrup}>Simpan</Button>
        </Group>
      </Modal>
    </Box>
  );
}
