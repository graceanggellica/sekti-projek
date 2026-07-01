export function buildCompletionSummary(items = [], {
  statusAccessor = (item) => item?.status,
  completedValues = ['COMPLETED'],
  inProgressValues = ['IN_PROGRESS'],
  notStartedValues = ['NOT_STARTED'],
} = {}) {
  const total = Array.isArray(items) ? items.length : 0;
  if (total === 0) {
    return {
      total: 0,
      completionRate: 0,
      completed: 0,
      inProgress: 0,
      notStarted: 0,
    };
  }

  let completed = 0;
  let inProgress = 0;
  let notStarted = 0;

  const completedSet = new Set(completedValues.map((v) => String(v).toUpperCase()))
  const inProgressSet = new Set(inProgressValues.map((v) => String(v).toUpperCase()))
  const notStartedSet = new Set(notStartedValues.map((v) => String(v).toUpperCase()))

  for (const item of items) {
    const rawStatus = statusAccessor(item);
    const status = typeof rawStatus === 'string' ? rawStatus.toUpperCase() : '';

    if (completedSet.has(status)) {
      completed += 1;
    } else if (inProgressSet.has(status)) {
      inProgress += 1;
    } else if (notStartedSet.has(status)) {
      notStarted += 1;
    } else {
      notStarted += 1;
    }
  }

  if (notStarted === 0 && completed + inProgress < total) {
    notStarted = total - (completed + inProgress);
  }

  const completionRate = total > 0 ? Number(((completed / total) * 100).toFixed(1)) : 0;

  return {
    total,
    completionRate,
    completed,
    inProgress,
    notStarted,
  };
}

