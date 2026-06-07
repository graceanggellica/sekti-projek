"use client";
import { Container, Skeleton, Stack } from "@mantine/core";

export default function RouteSkeleton() {
  return (
    <Container size="lg" py="lg">
      <Stack gap="md">
        <Skeleton height={28} width={200} radius="sm" />
        <Skeleton height={16} width={280} />
        <Skeleton height={140} radius="md" />
        <Skeleton height={16} width={240} />
        <Skeleton height={280} radius="md" />
      </Stack>
    </Container>
  );
}

