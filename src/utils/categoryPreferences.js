import { KNOWN_CATEGORY_TARGETS, SYSTEM_DOMAIN_NODES } from '../constants/defaultNodes';

export function getPreferenceTargets(nodes) {
  const activeNodes = nodes
    .filter((node) => node.level > 0 && node.status !== 'pending' && node.status !== 'merged')
    .map((node) => toTarget(node, nodes));
  const systemTargets = SYSTEM_DOMAIN_NODES.map((node) => ({
    ...node,
    level: 1,
    path: [node.name],
    status: 'system',
  }));

  return uniqueTargets([...KNOWN_CATEGORY_TARGETS, ...activeNodes, ...systemTargets]);
}

export function buildPreferencePattern({ sourceNode, targetNode, note }) {
  const source = getSourceLabel(sourceNode);
  const target = targetNode.path.join(' / ');
  const detail = note?.trim();

  if (detail) {
    return `当日志或待确认分类包含「${source}」时，主分类归入「${target}」。补充规则：${detail}`;
  }

  return `当日志或待确认分类包含「${source}」时，主分类归入「${target}」。`;
}

export function applyCategoryPreference(data, preference) {
  const targetNode = preference.targetNode;
  const nextPreference = {
    id: `${Date.now()}-${targetNode.id}`,
    sourceNodeId: preference.sourceNode.id,
    sourceName: getSourceLabel(preference.sourceNode),
    targetNodeId: targetNode.id,
    targetName: targetNode.name,
    targetPath: targetNode.path,
    targetColor: targetNode.color,
    pattern: preference.pattern,
    createdAt: new Date().toISOString(),
  };

  return {
    ...data,
    entries: reclassifyEntries(data.entries, preference.sourceNode, targetNode),
    nodes: upsertTargetNode(data.nodes, targetNode),
    preferences: [...(data.preferences || []), nextPreference],
  };
}

export function acceptPendingNode(data, sourceNode) {
  const acceptedNode = {
    id: sourceNode.id,
    name: sourceNode.name,
    parentId: sourceNode.parentId || 'study',
    path: sourceNode.path,
    level: sourceNode.level || 2,
    color: sourceNode.color,
    status: 'active',
    tags: sourceNode.tags || [],
  };

  return {
    ...data,
    entries: reclassifyEntries(data.entries, sourceNode, acceptedNode),
    nodes: upsertTargetNode(data.nodes, acceptedNode),
  };
}

export function findPreferenceMatch(text, preferences = []) {
  const lower = text.toLowerCase();
  return preferences.find((preference) => getPreferenceTokens(preference).some((token) => lower.includes(token)));
}

function reclassifyEntries(entries, sourceNode, targetNode) {
  return Object.fromEntries(Object.entries(entries).map(([date, dayEntries]) => [
    date,
    dayEntries.map((entry) => ({
      ...entry,
      analysis: {
        ...entry.analysis,
        classified: entry.analysis?.classified?.map((activity) => (
          matchesSource(activity, sourceNode) ? reclassifyActivity(activity, targetNode) : activity
        )) || [],
      },
    })),
  ]));
}

function reclassifyActivity(activity, targetNode) {
  return {
    ...activity,
    lineId: targetNode.id,
    lineName: targetNode.name,
    nodeId: targetNode.id,
    nodeName: targetNode.name,
    nodePath: targetNode.path,
    nodeStatus: 'active',
    color: targetNode.color,
    tags: Array.from(new Set([...(activity.tags || []), ...(targetNode.tags || [])])).slice(0, 5),
  };
}

function matchesSource(activity, sourceNode) {
  return activity.nodeId === sourceNode.id
    || activity.lineId === sourceNode.id
    || activity.nodeName === sourceNode.name
    || activity.lineName === sourceNode.name;
}

function upsertTargetNode(nodes, targetNode) {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  nodeMap.set(targetNode.id, {
    ...nodeMap.get(targetNode.id),
    ...targetNode,
    status: 'active',
  });
  return Array.from(nodeMap.values());
}

function toTarget(node, nodes) {
  return {
    id: node.id,
    name: node.name,
    parentId: node.parentId,
    path: getNodePath(node, nodes),
    color: node.color,
    level: node.level,
    status: node.status,
    tags: node.tags || [],
  };
}

function getNodePath(node, nodes) {
  const nodeById = new Map(nodes.map((item) => [item.id, item]));
  const path = [];
  let current = node;

  while (current && current.id !== 'root') {
    path.unshift(current.name);
    current = nodeById.get(current.parentId);
  }

  return path.length > 0 ? path : [node.name];
}

function uniqueTargets(targets) {
  const targetMap = new Map();
  targets.forEach((target) => {
    targetMap.set(target.id, target);
  });
  return Array.from(targetMap.values());
}

function getSourceLabel(sourceNode) {
  return sourceNode.path?.join(' / ') || sourceNode.name;
}

function getPreferenceTokens(preference) {
  return [preference.sourceName, preference.pattern]
    .flatMap((value) => String(value || '').toLowerCase().split(/[\\s/，,、。:：]+/))
    .filter((token) => token.length >= 2);
}
