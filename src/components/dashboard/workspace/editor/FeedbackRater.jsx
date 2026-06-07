"use client";

import { useState } from "react";
import { Button, Group, Rating, Stack, Text } from "@mantine/core";
import { IconCheck } from "@tabler/icons-react";

export function FeedbackRater({ feedbackId, assistId, initialRating, onComplete, type = "feedback" }) {
  const [rating, setRating] = useState(initialRating || 0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(!!initialRating);

  const handleRate = async () => {
    if (rating === 0) return;
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/ai/rate-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feedbackId: type === "feedback" ? feedbackId : undefined,
          assistId: type === "assist" ? assistId : undefined,
          rating,
          type,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to submit rating");
      }

      setSubmitted(true);
      onComplete();
    } catch (error) {
      console.error("Rating submission error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <Group justify="center" mt="sm">
        <IconCheck size={16} color="teal" />
        <Text size="xs" c="dimmed">
          Terima kasih atas feedback Anda!
        </Text>
      </Group>
    );
  }

  const ratingLabel = type === "assist" ? "Beri penilaian untuk bantuan AI ini:" : "Beri penilaian untuk feedback ini:";

  return (
    <Stack align="center" mt="sm" gap="xs">
      <Text size="sm" fw={500}>
        {ratingLabel}
      </Text>
      <Rating value={rating} onChange={setRating} />
      <Button size="xs" variant="light" onClick={handleRate} disabled={rating === 0 || isSubmitting} loading={isSubmitting}>
        Kirim Penilaian
      </Button>
    </Stack>
  );
}
