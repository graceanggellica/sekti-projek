import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const CLASS_EXTENSION_KEYS = [
  "https://app.example.com/xapi/ext/userClass",
  "userClass",
  "allowedClass",
];

const WEEK_EXTENSION_KEYS = [
  "https://sekti.app/xapi/extensions/week-key",
];

export function clampDays(value, fallback = 14) {
  const n = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(n, 90));
}

function toNumber(value) {
  if (value == null) return 0;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatDay(date) {
  return date.toISOString().slice(0, 10);
}

function buildTimelineBuckets(start, end) {
  const buckets = [];
  const cursor = new Date(start.getTime());
  cursor.setUTCHours(0, 0, 0, 0);
  const endDate = new Date(end.getTime());
  endDate.setUTCHours(0, 0, 0, 0);

  while (cursor <= endDate) {
    buckets.push({ key: formatDay(cursor), count: 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return buckets;
}

export function computeTimeWindow(days) {
  const now = new Date();
  const end = now;
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  return { start, end, days };
}

function buildWhere({ start, end, filters = {} }) {
  const clauses = [
    Prisma.sql`"timestamp" >= ${start}`,
    Prisma.sql`"timestamp" < ${end}`,
  ];

  if (filters.verb) {
    clauses.push(Prisma.sql`verb_id = ${filters.verb}`);
  }

  if (filters.className) {
    const target = filters.className.trim();
    if (target) {
      const extensionChecks = CLASS_EXTENSION_KEYS.map((key) =>
        Prisma.sql`context->'extensions'->>${Prisma.raw(`'${key}'`)} = ${target}`
      );
      const userKelas = Prisma.sql`user_id IN (SELECT id FROM users WHERE kelas = ${target})`;
      const mahasiswaClass = Prisma.sql`user_id IN (SELECT user_id FROM mahasiswa WHERE "className" = ${target})`;
      const orClauses = Prisma.join([...extensionChecks, userKelas, mahasiswaClass], ' OR ');
      clauses.push(Prisma.sql`(${orClauses})`);
    }
  }

  if (filters.week) {
    const target = filters.week.trim();
    if (target) {
      const extensionChecks = WEEK_EXTENSION_KEYS.map((key) =>
        Prisma.sql`context->'extensions'->>${Prisma.raw(`'${key}'`)} = ${target}`
      );
      const likePattern = `%${target}%`;
      const objectMatch = Prisma.sql`object_id ILIKE ${likePattern}`;
      const orClauses = Prisma.join([...extensionChecks, objectMatch], ' OR ');
      clauses.push(Prisma.sql`(${orClauses})`);
    }
  }

  return Prisma.join(clauses, ' AND ');
}

export async function fetchXapiOverview({ windowDays, className, week, verb }) {
  const { start, end, days } = computeTimeWindow(windowDays);
  const filters = { className, week, verb };
  const whereClause = buildWhere({ start, end, filters });

  const [activityRows, verbRows, objectRows, resultRows, durationRows] = await prisma.$transaction([
    prisma.$queryRaw`
      SELECT DATE("timestamp") AS day, COUNT(*)::bigint AS total
      FROM xapi_statements
      WHERE ${whereClause}
      GROUP BY day
      ORDER BY day ASC
    `,
    prisma.$queryRaw`
      SELECT verb_id, COUNT(*)::bigint AS total
      FROM xapi_statements
      WHERE ${whereClause}
      GROUP BY verb_id
      ORDER BY total DESC
      LIMIT 8
    `,
    prisma.$queryRaw`
      SELECT object_id, COUNT(*)::bigint AS total
      FROM xapi_statements
      WHERE ${whereClause}
      GROUP BY object_id
      ORDER BY total DESC
      LIMIT 8
    `,
    prisma.$queryRaw`
      SELECT
        COUNT(*) FILTER (WHERE result IS NOT NULL) AS with_result,
        COUNT(*) FILTER (WHERE (result->>'completion') IS NOT NULL) AS with_completion,
        COUNT(*) FILTER (WHERE (result->>'completion')::boolean = TRUE) AS completion_true,
        COUNT(*) FILTER (WHERE (result->>'success') IS NOT NULL) AS with_success,
        COUNT(*) FILTER (WHERE (result->>'success')::boolean = TRUE) AS success_true,
        COUNT(*) FILTER (WHERE result->'score' IS NOT NULL) AS with_score,
        AVG((result->'score'->>'scaled')::double precision)
          FILTER (WHERE (result->'score'->>'scaled') IS NOT NULL) AS avg_scaled,
        AVG((result->'score'->>'raw')::double precision)
          FILTER (WHERE (result->'score'->>'raw') IS NOT NULL) AS avg_raw
      FROM xapi_statements
      WHERE ${whereClause}
    `,
    prisma.$queryRaw`
      SELECT
        COUNT(*) FILTER (
          WHERE (result->>'duration') IS NOT NULL
            AND length(replace(result->>'duration', 'undefined', '')) > 0
            AND replace(result->>'duration', 'undefined', '') ~ '^[0-9PTMHSD\.]+$'
        ) AS with_duration,
        AVG(
          CASE
            WHEN (result->>'duration') IS NOT NULL
              AND length(replace(result->>'duration', 'undefined', '')) > 0
              AND replace(result->>'duration', 'undefined', '') ~ '^[0-9PTMHSD\.]+$'
            THEN EXTRACT(EPOCH FROM replace(result->>'duration', 'undefined', '')::interval)
            ELSE NULL
          END
        ) AS avg_seconds
      FROM xapi_statements
      WHERE ${whereClause}
    `,
  ]);

  const activityBuckets = buildTimelineBuckets(start, end);
  for (const row of activityRows) {
    const day = row.day instanceof Date ? row.day : new Date(row.day);
    const key = formatDay(day);
    const bucket = activityBuckets.find((b) => b.key === key);
    if (bucket) bucket.count = toNumber(row.total);
  }

  const topVerbs = verbRows.map((row) => ({ id: row.verb_id, count: toNumber(row.total) }));
  const topObjects = objectRows.map((row) => ({ id: row.object_id, count: toNumber(row.total) }));

  const resultStats = resultRows[0] ?? {};
  const completionDenom = toNumber(resultStats.with_completion);
  const completionTrue = toNumber(resultStats.completion_true);
  const successDenom = toNumber(resultStats.with_success);
  const successTrue = toNumber(resultStats.success_true);
  const avgScaled = resultStats.avg_scaled;
  const avgScaledNumber = avgScaled == null ? null : Number(avgScaled);

  const avgRaw = resultStats.avg_raw;
  const avgRawNumber = avgRaw == null ? null : Number(avgRaw);

  const withScore = toNumber(resultStats.with_score);
  const withResult = toNumber(resultStats.with_result);

  const durationStats = durationRows[0] ?? {};
  const durationSamples = toNumber(durationStats.with_duration);
  const avgSeconds =
    durationStats.avg_seconds == null ? null : Number(durationStats.avg_seconds);

  return {
    timeRange: {
      days,
      from: start.toISOString(),
      to: end.toISOString(),
    },
    activityTrend: activityBuckets.map((bucket) => ({ date: bucket.key, count: bucket.count })),
    topVerbs,
    topObjects,
    resultSummary: {
      statementsWithResult: withResult,
      statementsWithCompletion: completionDenom,
      completionTrue,
      completionRate: completionDenom > 0 ? Number(((completionTrue / completionDenom) * 100).toFixed(1)) : 0,
      statementsWithSuccess: successDenom,
      successTrue,
      successRate: successDenom > 0 ? Number(((successTrue / successDenom) * 100).toFixed(1)) : 0,
      statementsWithScore: withScore,
      averageScaledScore: avgScaledNumber == null ? null : Number(avgScaledNumber.toFixed(4)),
      averageRawScore: avgRawNumber == null ? null : Number(avgRawNumber.toFixed(2)),
    },
    durationSummary: {
      samples: durationSamples,
      averageSeconds: avgSeconds == null ? null : Number(avgSeconds.toFixed(2)),
    },
  };
}

