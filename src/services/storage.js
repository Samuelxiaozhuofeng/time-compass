import { DEFAULT_NODES, LEGACY_LINE_NODE_MAP } from '../constants/defaultNodes';

const STORAGE_KEY = 'time-compass-data';

export function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return getDefaultData();
  }

  return normalizeData(JSON.parse(raw));
}

export function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getDefaultData() {
  return { nodes: DEFAULT_NODES, entries: {}, preferences: [] };
}

function normalizeData(data) {
  const entries = data.entries || {};
  const nodes = data.nodes || migrateLegacyLines(data.lines || []);
  return {
    ...data,
    entries,
    nodes: mergeSystemNodes(nodes),
    preferences: data.preferences || [],
  };
}

function mergeSystemNodes(nodes) {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  DEFAULT_NODES.forEach((node) => {
    nodeMap.set(node.id, { ...node, ...nodeMap.get(node.id) });
  });
  return Array.from(nodeMap.values());
}

function migrateLegacyLines(lines) {
  const legacyNodes = lines.map((line) => {
    const blueprint = LEGACY_LINE_NODE_MAP[line.id] || {};
    return {
      id: line.id,
      name: blueprint.name || line.name,
      parentId: blueprint.parentId || 'study',
      level: 2,
      status: 'active',
      color: blueprint.color || line.color,
      description: line.desc,
    };
  });

  return [...DEFAULT_NODES, ...legacyNodes];
}
