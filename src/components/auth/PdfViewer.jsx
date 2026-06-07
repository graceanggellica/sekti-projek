// src/components/PdfViewer.jsx
'use client';
import { Card, Text, Title, Group, Paper, Code, Box } from '@mantine/core';

export default function PdfViewer({ content }) {
  return (
    <Card shadow="sm" padding="lg" radius="md" withBorder>
      <Title order={2} mb="xl">{content.title}</Title>
      
      <Text mb="md">{content.description}</Text>

      {content.sections.map((section, index) => (
        <Box key={index} mb="xl">
          <Title order={4} mb="sm" c="blue.7">{section.title}</Title>
          
          {section.type === 'text' && (
            <Text>{section.content}</Text>
          )}
          
          {section.type === 'code' && (
            <Paper p="md" bg="gray.0" style={{ overflowX: 'auto' }}>
              <Code block style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                {section.content}
              </Code>
            </Paper>
          )}
          
          {section.type === 'output' && (
            <Paper p="md" bg="green.0" mt="sm">
              <Text fw={500}>Output:</Text>
              <Code block color="green" style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                {section.content}
              </Code>
            </Paper>
          )}
        </Box>
      ))}
    </Card>
  );
}