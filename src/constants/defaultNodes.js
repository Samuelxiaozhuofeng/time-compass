export const ROOT_NODE_ID = 'root';

export const SYSTEM_DOMAIN_NODES = [
  { id: 'work', name: '工作', color: '#4F8BFF' },
  { id: 'study', name: '学习', color: '#00C853' },
  { id: 'life', name: '生活', color: '#FFD166' },
  { id: 'health', name: '健康', color: '#FF5C7A' },
];

export const DEFAULT_NODES = [
  {
    id: ROOT_NODE_ID,
    name: '你的生活',
    parentId: null,
    level: 0,
    status: 'system',
    color: '#e8e8e8',
  },
  ...SYSTEM_DOMAIN_NODES.map((node) => ({
    ...node,
    parentId: ROOT_NODE_ID,
    level: 1,
    status: 'system',
  })),
];

export const LEGACY_LINE_NODE_MAP = {
  'jp-input': {
    name: '日语输入',
    parentId: 'study',
    path: ['学习', '语言输入', '日语输入'],
    color: '#4F8BFF',
    tags: ['日语', '输入', '听读'],
  },
  'jp-output': {
    name: '日语输出',
    parentId: 'study',
    path: ['学习', '语言输出', '日语输出'],
    color: '#00C853',
    tags: ['日语', '输出', '表达'],
  },
  'es-input': {
    name: '西语输入',
    parentId: 'study',
    path: ['学习', '语言输入', '西语输入'],
    color: '#FF8A3D',
    tags: ['西语', '输入', '词汇'],
  },
  'es-output': {
    name: '西语输出',
    parentId: 'study',
    path: ['学习', '语言输出', '西语输出'],
    color: '#B56BFF',
    tags: ['西语', '输出', '口语'],
  },
  teaching: {
    name: '教学执行',
    parentId: 'work',
    path: ['工作', '教学执行'],
    color: '#FFD166',
    tags: ['教学', '课堂', '雅思'],
  },
  subtitle: {
    name: '字幕制作',
    parentId: 'work',
    path: ['工作', '字幕制作'],
    color: '#28C2FF',
    tags: ['字幕', '翻译', '视频'],
  },
  reading: {
    name: '阅读输入',
    parentId: 'study',
    path: ['学习', '阅读输入'],
    color: '#FF5C7A',
    tags: ['阅读', '笔记', '概念'],
  },
};

export const KNOWN_CATEGORY_TARGETS = Object.entries(LEGACY_LINE_NODE_MAP).map(([id, node]) => ({
  id,
  name: node.name,
  parentId: node.parentId,
  path: node.path,
  color: node.color,
  level: node.path.length,
  status: 'active',
  tags: node.tags,
}));
