"use client";

import { Container, Title, Text, Paper, Stack } from "@mantine/core";

export default function VerifyEmailPage() {
  return (
    <Container size="sm" py="xl">
      <Paper withBorder p="xl" radius="lg">
        <Stack gap="sm">
          <Title order={2}>Verify your email</Title>
          <Text>We&apos;ve sent a confirmation link to your email address. Please check your inbox and click the link to complete verification.</Text>
        </Stack>
      </Paper>
    </Container>
  );
}
