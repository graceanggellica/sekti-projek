// src/app/dashboard/workspace/editor/results/page.jsx
'use client';
import { 
  Container, 
  Title, 
  Text, 
  Group, 
  Avatar, 
  Button, 
  Card, 
  ActionIcon,
  Code,
  Box,
  Paper,
  Table
} from '@mantine/core';
import { IconArrowLeft, IconCheck, IconSchool, IconCode, IconX, IconBook, IconHome } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function CodeResultsPage() {
  const router = useRouter();

  return (
    <Container size="xl" py="md">
      {/* Header Section */}
      <Group justify="space-between" mb="xl">
        <Group>
          <ActionIcon 
            variant="subtle" 
            size="lg" 
            onClick={() => router.push('/auth/dashboard/workspace/editor')}
          >
            <IconArrowLeft size={20} />
          </ActionIcon>
          <ActionIcon 
            variant="subtle" 
            size="lg" 
            onClick={() => router.push('/auth/dashboard')}
            title="Home"
          >
            <IconHome size={20} />
          </ActionIcon>
          <Title order={1} c="teal.6">VibesCoding</Title>
        </Group>
        <Group>
          <Button 
            variant="subtle" 
            leftSection={<IconBook size={16} />}
            component={Link}
            href="/auth/dashboard/course"
            >
            Course
            </Button>
          <Button 
            variant="subtle" 
            leftSection={<IconCode size={16} />}
            component={Link}
            href="/auth/dashboard/workspace"
          >
            Workspace
          </Button>
          <Button 
            variant="subtle" 
            leftSection={<IconSchool size={16} />}
            component={Link}
            href="/auth/dashboard/quiz"
          >
            Quiz
          </Button>
          <Group>
            <Avatar radius="xl" />
            <Text>Jhon Doe</Text>
          </Group>
        </Group>
      </Group>

      <Card shadow="sm" padding="lg">
        <Title order={2} mb="md">Code Analysis Results</Title>
        
        {/* Code Display */}
        <Paper p="md" bg="gray.0" mb="md">
          <Code block style={{ fontFamily: 'monospace', fontSize: '12px' }}>
{`1  // Kelas untuk merepresentasikan sebuah mobil  
2  class Mobil {  
3      // Atribut  
4      private String merek;  
5      private String warna;  
6      private int tahun;  
7  
8      // Konstruktor  
9      public Mobil(String merek, String warna, int tahun) {  
10     this.merek = merek;  
11     this.warna = warna;  
12     this.tahun = tahun;  
13     }  
14 
15     // Method untuk menampilkan informasi mobil  
16     public void tampilkanInfo() {  
17     System.out.println("Merek Mobil: " + merek);  
18     System.out.println("Warna Mobil: " + warna);  
19     System.out.println("Tahun Mobil: " + tahun);  
20     }  
21 
22     // Getter dan Setter  
23     public String getMerek() {  
24     return merek;  
25     }`}
          </Code>
        </Paper>

        {/* Description */}
        <Box mb="xl">
          <Title order={4} mb="sm">Description</Title>
          <Group gap="xs" mb="sm">
            <Button variant="subtle" size="xs">Editorial</Button>
            <Button variant="subtle" size="xs">Saltiman</Button>
            <Button variant="subtle" size="xs">Submissions</Button>
          </Group>
          <Text size="sm">
            Complete Java class implementation for a Car with proper OOP principles.
          </Text>
        </Box>

        {/* Test Results */}
        <Box mb="xl">
          <Title order={4} mb="md">Test Results</Title>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>TestCase</Table.Th>
                <Table.Th>Test Result</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              <Table.Tr>
                <Table.Td>Case 1</Table.Td>
                <Table.Td>
                  <Group>
                    <IconCheck size={16} color="green" />
                    <Text size="sm">
                      Merek Mobil: Toyota\nWarna Mobil: Merah\nTahun Mobil: 2022
                    </Text>
                  </Group>
                </Table.Td>
              </Table.Tr>
              <Table.Tr>
                <Table.Td>Case 2</Table.Td>
                <Table.Td>
                  <Group>
                    <IconX size={16} color="red" />
                    <Text size="sm">Failed - NullPointerException</Text>
                  </Group>
                </Table.Td>
              </Table.Tr>
              <Table.Tr>
                <Table.Td>Case 3</Table.Td>
                <Table.Td>
                  <Group>
                    <IconCheck size={16} color="green" />
                    <Text size="sm">All tests passed</Text>
                  </Group>
                </Table.Td>
              </Table.Tr>
            </Table.Tbody>
          </Table>
        </Box>

        {/* AI Feedback */}
        <Box>
          <Title order={4} mb="md">Feedback AI</Title>
          <Paper p="md" bg="blue.0">
            <Text size="sm">
              Good implementation! Suggestions:
              - Add setter methods for all attributes
              - Implement input validation in constructor
              - Consider adding toString() method
              - Add error handling for invalid inputs
            </Text>
          </Paper>
        </Box>
      </Card>

      <Group justify="center" mt="xl">
        <Button variant="outline" onClick={() => router.push('/auth/dashboard/workspace/editor')}>
          ← Back to Editor
        </Button>
        <Button color="teal" onClick={() => router.push('/auth/dashboard/workspace')}>
          Back to Workspace
        </Button>
      </Group>
    </Container>
  );
}