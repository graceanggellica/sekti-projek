import { useEffect, useMemo, useState } from "react";
import { ActionIcon, Button, Group, Modal, NumberInput, Stack, Text, TextInput, UnstyledButton } from "@mantine/core";
import { IconCalendar, IconChevronLeft, IconChevronRight, IconX } from "@tabler/icons-react";

const formatDisplay = (value) => {
  if (!(value instanceof Date) || Number.isNaN(value?.getTime?.())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(value);
};

const normalizeDate = (value) => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  return null;
};

const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const pad = (input) => String(input ?? 0).padStart(2, "0");

const extractTime = (value) => {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    return { hours: 0, minutes: 0 };
  }
  return { hours: value.getHours(), minutes: value.getMinutes() };
};

const addMonths = (date, offset) => {
  const next = new Date(date);
  next.setMonth(next.getMonth() + offset);
  return next;
};

const getCalendarDays = (viewDate) => {
  const firstOfMonth = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
  const firstWeekday = (firstOfMonth.getDay() + 6) % 7; // 0 = Mon
  const startDate = new Date(firstOfMonth);
  startDate.setDate(firstOfMonth.getDate() - firstWeekday);

  const days = [];
  for (let i = 0; i < 42; i += 1) {
    const day = new Date(startDate);
    day.setDate(startDate.getDate() + i);
    days.push(day);
  }
  return days;
};

const isSameDay = (a, b) =>
  a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export default function SimpleDateTimePicker({
  label,
  value,
  onChange,
  placeholder = "Pilih tanggal & waktu",
  withAsterisk,
  error,
  minDate,
  maxDate,
  disabled,
}) {
  const [opened, setOpened] = useState(false);
  const [viewDate, setViewDate] = useState(() => normalizeDate(value) || new Date());
  const [selectedDate, setSelectedDate] = useState(() => normalizeDate(value));
  const [{ hours, minutes }, setTime] = useState(() => extractTime(value));
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    if (opened) {
      const normalized = normalizeDate(value);
      setSelectedDate(normalized);
      setViewDate(normalized || new Date());
      const { hours: h, minutes: m } = extractTime(value);
      setTime({ hours: h, minutes: m });
      setModalError("");
    }
  }, [opened, value]);

  const displayValue = useMemo(() => formatDisplay(normalizeDate(value)), [value]);

  const calendarDays = useMemo(() => getCalendarDays(viewDate), [viewDate]);

  const handleDayClick = (day) => {
    setSelectedDate(day);
    setModalError("");
  };

  const toggleModal = () => {
    if (disabled) return;
    setOpened((prev) => !prev);
  };

  const clearValue = (event) => {
    event.stopPropagation();
    if (disabled) return;
    onChange?.(null);
  };

  const applySelection = () => {
    if (!selectedDate) {
      setModalError("Pilih tanggal terlebih dahulu");
      return;
    }

    const safeHours = Number.isFinite(hours) ? hours : 0;
    const safeMinutes = Number.isFinite(minutes) ? minutes : 0;

    const combined = new Date(selectedDate);
    combined.setHours(safeHours, safeMinutes, 0, 0);

    if (minDate && combined < minDate) {
      setModalError("Tanggal lebih awal dari batas minimum");
      return;
    }
    if (maxDate && combined > maxDate) {
      setModalError("Tanggal melampaui batas maksimum");
      return;
    }

    onChange?.(combined);
    setOpened(false);
  };

  const isDisabledDay = (day) => {
    if (minDate && day < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())) return true;
    if (maxDate && day > new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate())) return true;
    return false;
  };

  return (
    <>
      <TextInput
        label={label}
        value={displayValue}
        placeholder={placeholder}
        readOnly
        withAsterisk={withAsterisk}
        error={error}
        onClick={toggleModal}
        rightSection={
          <Group gap={4} align="center">
            {value ? (
              <ActionIcon size="sm" variant="subtle" color="gray" onClick={clearValue} disabled={disabled}>
                <IconX size={14} />
              </ActionIcon>
            ) : null}
            <ActionIcon size="sm" variant="light" color="teal" onClick={toggleModal} disabled={disabled}>
              <IconCalendar size={14} />
            </ActionIcon>
          </Group>
        }
        styles={{ input: { cursor: disabled ? "not-allowed" : "pointer" } }}
        disabled={disabled}
      />

      <Modal opened={opened} onClose={() => setOpened(false)} title={label || "Pilih tanggal"} centered>
        <Stack gap="sm">
          <Group justify="space-between" align="center">
            <ActionIcon variant="subtle" onClick={() => setViewDate(addMonths(viewDate, -1))}>
              <IconChevronLeft size={18} />
            </ActionIcon>
            <Text fw={600}>
              {new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(viewDate)}
            </Text>
            <ActionIcon variant="subtle" onClick={() => setViewDate(addMonths(viewDate, 1))}>
              <IconChevronRight size={18} />
            </ActionIcon>
          </Group>

          <Stack gap={4}>
            <Group gap={4} justify="space-between">
              {DAYS.map((day) => (
                <Text key={day} size="xs" fw={600} ta="center" style={{ width: "2.25rem" }}>
                  {day}
                </Text>
              ))}
            </Group>
            {Array.from({ length: 6 }).map((_, weekIndex) => (
              <Group key={weekIndex} gap={4} justify="space-between">
                {calendarDays.slice(weekIndex * 7, weekIndex * 7 + 7).map((day) => {
                  const inMonth = day.getMonth() === viewDate.getMonth();
                  const disabledDay = isDisabledDay(day);
                  const selected = isSameDay(day, selectedDate);

                  return (
                    <UnstyledButton
                      key={day.toISOString()}
                      onClick={() => (!disabledDay ? handleDayClick(day) : undefined)}
                      style={{
                        width: "2.25rem",
                        height: "2.25rem",
                        borderRadius: "50%",
                        textAlign: "center",
                        lineHeight: "2.25rem",
                        background: selected ? "var(--mantine-color-teal-5)" : "transparent",
                        color: disabledDay
                          ? "var(--mantine-color-gray-5)"
                          : selected
                          ? "var(--mantine-color-white)"
                          : inMonth
                          ? "var(--mantine-color-dark-7)"
                          : "var(--mantine-color-gray-6)",
                        border: selected ? "none" : "1px solid var(--mantine-color-gray-3)",
                        cursor: disabledDay ? "not-allowed" : "pointer",
                      }}
                    >
                      {day.getDate()}
                    </UnstyledButton>
                  );
                })}
              </Group>
            ))}
          </Stack>

          <Group align="flex-end" gap="xs">
            <NumberInput
              label="Jam"
              value={hours}
              onChange={(val) => {
                const next = Number(val ?? 0);
                setTime({ hours: Math.min(Math.max(next, 0), 23), minutes });
                setModalError("");
              }}
              min={0}
              max={23}
              step={1}
              clampBehavior="strict"
              hideControls
              maw={80}
            />
            <Text fw={600} pb={8}>
              :
            </Text>
            <NumberInput
              label="Menit"
              value={minutes}
              onChange={(val) => {
                const next = Number(val ?? 0);
                setTime({ hours, minutes: Math.min(Math.max(next, 0), 59) });
                setModalError("");
              }}
              min={0}
              max={59}
              step={1}
              clampBehavior="strict"
              hideControls
              maw={80}
            />
          </Group>

          {modalError ? (
            <Text size="xs" c="red">
              {modalError}
            </Text>
          ) : null}

          <Group justify="flex-end">
            <Button variant="default" onClick={() => setOpened(false)}>
              Batal
            </Button>
            <Button onClick={applySelection}>Gunakan</Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}
