import { calculateExp, getStage } from './exp';

const WAKING_MINUTES_PER_WEEK = 7 * 16 * 60;
const DORMANT_DAYS = 14;

function getRecentEntries(entries, days) {
  const now = new Date();
  const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  return Object.entries(entries).filter(([dateStr]) => new Date(dateStr) >= since);
}

function getActivityNodeId(activity) {
  return activity.nodeId || activity.lineId || activity.primaryCategoryNodeId;
}

function getActivityNodeName(activity) {
  return activity.nodeName || activity.lineName || activity.primaryCategoryPath?.at(-1) || activity.activity;
}

function getActivityStatus(activity) {
  return activity.nodeStatus || activity.primaryCategoryStatus || 'active';
}

export function getNodeActivityStats(nodes, entries) {
  const stats = new Map(nodes.map((node) => [
    node.id,
    {
      ...node,
      totalMinutes: 0,
      totalExp: 0,
      lastActivityAt: null,
      tags: new Set(),
      activityCount: 0,
    },
  ]));

  Object.values(entries).forEach((dayEntries) => {
    dayEntries.forEach((entry) => {
      entry.analysis?.classified?.forEach((activity) => {
        const nodeId = getActivityNodeId(activity);
        if (!nodeId) {
          return;
        }

        const current = stats.get(nodeId) || {
          id: nodeId,
          name: getActivityNodeName(activity),
          parentId: 'study',
          level: 2,
          status: getActivityStatus(activity),
          color: activity.color,
          path: activity.nodePath || activity.primaryCategoryPath,
          totalMinutes: 0,
          totalExp: 0,
          lastActivityAt: null,
          tags: new Set(),
          activityCount: 0,
        };
        const minutes = activity.minutes || 0;
        const exp = activity.expAwarded || calculateExp(minutes, activity.quality);
        const timestamp = entry.timestamp || entry.created_at;

        activity.tags?.forEach((tag) => current.tags.add(tag));
        stats.set(nodeId, {
          ...current,
          path: current.path || activity.nodePath || activity.primaryCategoryPath,
          status: current.status === 'system' ? 'system' : getActivityStatus(activity),
          totalMinutes: current.totalMinutes + minutes,
          totalExp: current.totalExp + exp,
          lastActivityAt: getLaterDate(current.lastActivityAt, timestamp),
          activityCount: current.activityCount + 1,
        });
      });
    });
  });

  return Array.from(stats.values()).map((node) => ({
    ...node,
    status: getDerivedStatus(node),
    stage: getStage(node.totalExp, getDerivedStatus(node)),
    tags: Array.from(node.tags || []),
  }));
}

export function getDashboardStats(nodes, entries) {
  const nodeStats = getNodeActivityStats(nodes, entries);
  const contentNodes = nodeStats.filter((node) => node.level > 0);
  const activeNodes = contentNodes
    .filter((node) => node.totalMinutes > 0 && node.status !== 'pending')
    .sort((a, b) => b.totalMinutes - a.totalMinutes);
  const dormantNodes = contentNodes
    .filter((node) => node.status === 'dormant')
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'));
  const pendingNodes = contentNodes
    .filter((node) => node.status === 'pending')
    .sort((a, b) => b.totalMinutes - a.totalMinutes);

  return {
    activeNodes,
    dormantNodes,
    nodeStats,
    pendingNodes,
    totals: {
      exp: activeNodes.reduce((sum, node) => sum + node.totalExp, 0),
      minutes: activeNodes.reduce((sum, node) => sum + node.totalMinutes, 0),
      nodes: activeNodes.length,
      pending: pendingNodes.length,
    },
  };
}

export function getTimeStructure(nodes, entries) {
  const domainIds = new Set(['work', 'study', 'life', 'health']);
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const minutesByDomain = new Map();
  const recentEntries = getRecentEntries(entries, 7);

  recentEntries.forEach(([, dayEntries]) => {
    dayEntries.forEach((entry) => {
      entry.analysis?.classified?.forEach((activity) => {
        const domain = findDomain(nodeById, getActivityNodeId(activity), domainIds);
        minutesByDomain.set(domain.id, (minutesByDomain.get(domain.id) || 0) + (activity.minutes || 0));
      });
    });
  });

  const tracked = Array.from(minutesByDomain.values()).reduce((sum, value) => sum + value, 0);
  const domainData = Array.from(domainIds)
    .map((id) => nodeById.get(id))
    .filter(Boolean)
    .map((node) => ({
      name: node.name,
      value: minutesByDomain.get(node.id) || 0,
      color: node.color,
    }))
    .filter((item) => item.value > 0);

  return [
    ...domainData,
    { name: '未记录', value: Math.max(0, WAKING_MINUTES_PER_WEEK - tracked), color: '#2a2a2a' },
  ].filter((item) => item.value > 0);
}

export function getWeeklyReportStats(nodes, entries) {
  const recentEntries = getRecentEntries(entries, 7);
  const { activeNodes, dormantNodes, pendingNodes, totals } = getDashboardStats(nodes, entries);

  return {
    activeNodes: activeNodes.slice(0, 5),
    dormantNodes: dormantNodes.slice(0, 5),
    missingDays: getMissingDays(recentEntries),
    newNodes: pendingNodes.slice(0, 5),
    totalTracked: totals.minutes,
    weekEntries: recentEntries,
  };
}

function getLaterDate(current, next) {
  if (!next) {
    return current;
  }

  if (!current || new Date(next) > new Date(current)) {
    return next;
  }

  return current;
}

function getDerivedStatus(node) {
  if (node.status === 'system' || node.status === 'pending' || node.status === 'merged') {
    return node.status;
  }

  if (!node.lastActivityAt) {
    return node.status || 'active';
  }

  const daysInactive = (Date.now() - new Date(node.lastActivityAt).getTime()) / 86400000;
  return daysInactive >= DORMANT_DAYS ? 'dormant' : 'active';
}

function findDomain(nodeById, nodeId, domainIds) {
  let node = nodeById.get(nodeId);

  while (node) {
    if (domainIds.has(node.id)) {
      return node;
    }

    node = nodeById.get(node.parentId);
  }

  return nodeById.get('study') || { id: 'study', name: '学习', color: '#00C853' };
}

function getMissingDays(recentEntries) {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const daysWithEntries = new Set(recentEntries.map(([date]) => date));
  const allDays = [];

  for (const day = new Date(weekAgo); day <= now; day.setDate(day.getDate() + 1)) {
    allDays.push(new Date(day).toISOString().split('T')[0]);
  }

  return allDays.filter((day) => !daysWithEntries.has(day));
}
