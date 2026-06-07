"use client";

import { useState, useRef } from "react";
import {
    Container,
    Title,
    Text,
    Card,
    Group,
    Button,
    Box,
    ThemeIcon,
} from "@mantine/core";
import { DatePicker } from "@mantine/dates";
import "@mantine/dates/styles.css";
import { IconArrowRight } from "@tabler/icons-react";
import dayjs from "dayjs";

export default function ExportCalendarPage() {
    const [value, setValue] = useState([null, null]);
    const calendarRef = useRef(null);

    const scrollToCalendar = () => {
        calendarRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const handleExport = () => {
        if (!value[0] || !value[1]) {
            alert("Please select a valid date range first.");
            return;
        }

        const start = dayjs(value[0]);
        const end = dayjs(value[1]);

        const startDateFormatted = start.format("YYYYMMDD");
        const endDateFormatted = end.add(1, "day").format("YYYYMMDD");

        const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//SEKTI LMS//Calendar Export//EN
CALSCALE:GREGORIAN
BEGIN:VEVENT
UID:${new Date().getTime()}@sekti.web.id
DTSTAMP:${dayjs().format("YYYYMMDDTHHmmss\\Z")}
DTSTART;VALUE=DATE:${startDateFormatted}
DTEND;VALUE=DATE:${endDateFormatted}
SUMMARY:Exported Calendar Events
DESCRIPTION:Events exported from SEKTI LMS Dashboard
END:VEVENT
END:VCALENDAR`;

        const blob = new Blob([icsContent], {
            type: "text/calendar;charset=utf-8",
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.setAttribute("download", `calendar_${start.format("YYYY")}.ics`);

        document.body.appendChild(link);
        link.click();

        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <Container size="xl" py="xl">
            <Title order={2} mb="xs">
                Export Calendar
            </Title>

            <Text c="dimmed" mb="xl" size="sm" maw={750}>
                The calendar export allows you to create backup copy of events, which
                may be imported into other calendars. Updates made in the source
                calendar will not be reflected in the other calendars.
            </Text>

            <Card radius="lg" p="xl" shadow="sm" withBorder style={{ backgroundColor: '#fff' }}>
                <Group justify="space-between" mb="xl">
                    <Text fw={700} size="lg">Time period</Text>

                    <Button radius="md" color="blue" onClick={handleExport}>
                        Export Calendar
                    </Button>
                </Group>

                <Box style={{ border: "1px solid var(--mantine-color-gray-3)", borderRadius: "16px", padding: "24px" }}>
                    {/* START DATE - END DATE BUTTON */}
                    <Group gap="sm" mb="md">
                        <Text fw={600} c="teal.6" size="md">
                            {value[0]
                                ? dayjs(value[0]).format("D MMMM YYYY")
                                : "Start Date"}
                        </Text>

                        <IconArrowRight size={18} color="var(--mantine-color-dark-8)" />

                        <Text fw={600} c="teal.6" size="md">
                            {value[1]
                                ? dayjs(value[1]).format("D MMMM YYYY")
                                : "End Date"}
                        </Text>
                    </Group>

                    <div style={{ height: 1, backgroundColor: "var(--mantine-color-gray-3)", margin: "0 -24px 24px -24px" }} />

                    {/* CALENDAR */}
                    <Box ref={calendarRef}>
                        <DatePicker
                            type="range"
                            value={value}
                            onChange={setValue}
                            numberOfColumns={2}
                            size="md"
                            style={{ width: "100%" }}
                            styles={{
                                calendarHeader: {
                                    marginBottom: 20,
                                    maxWidth: "100%",
                                },
                                calendarHeaderLevel: {
                                    margin: "auto",
                                },
                                month: {
                                    flex: 1,
                                    width: "100%",
                                },
                                monthsList: {
                                    width: "100%",
                                    display: "flex",
                                    justifyContent: "space-between",
                                    gap: "2rem"
                                },
                                monthCell: {
                                    textAlign: "center",
                                },
                                day: {
                                    borderRadius: "50%",
                                    width: 44,
                                    height: 44,
                                    margin: "auto",
                                    fontSize: "14px"
                                },
                                weekday: {
                                    fontSize: "12px",
                                    paddingBottom: 10
                                }
                            }}
                            getDayProps={(date) => {
                                const start = value[0];
                                const end = value[1];

                                const isStart = start && dayjs(date).isSame(start, "day");
                                const isEnd = end && dayjs(date).isSame(end, "day");

                                const isBetween =
                                    start &&
                                    end &&
                                    dayjs(date).isAfter(start, "day") &&
                                    dayjs(date).isBefore(end, "day");

                                if (isStart || isEnd) {
                                    return {
                                        style: {
                                            backgroundColor: "var(--mantine-color-teal-6)",
                                            color: "white",
                                        },
                                    };
                                }

                                if (isBetween) {
                                    return {
                                        style: {
                                            backgroundColor: "var(--mantine-color-teal-0)",
                                            color: "var(--mantine-color-teal-7)",
                                        },
                                    };
                                }

                                return {};
                            }}
                        />
                    </Box>
                </Box>
            </Card>
        </Container>
    );
}