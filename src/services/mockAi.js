import { LEGACY_LINE_NODE_MAP } from '../constants/defaultNodes';
import { calculateExp } from '../utils/exp';
import { findPreferenceMatch } from '../utils/categoryPreferences';

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '');
}

function extractMinutes(text, nodeName, defaultMinutes) {
  const timePattern = new RegExp(
    `(${escapeRegExp(nodeName)})[^\\d]*(\\d+)\\s*(分钟|min|小时|h)`,
    'i',
  );
  const timeMatch = text.match(timePattern);

  if (!timeMatch) {
    return defaultMinutes;
  }

  const amount = Number.parseInt(timeMatch[2], 10);
  const unit = timeMatch[3];
  return unit === '小时' || unit === 'h' ? amount * 60 : amount;
}

function buildInsight(classified) {
  if (classified.length === 0) {
    return '没有检测到明确的主分类。今天这条记录更接近工作、学习、生活，还是健康？';
  }

  const maxNode = classified.reduce((a, b) => (a.minutes > b.minutes ? a : b));
  const teachingEntry = classified.find((item) => item.nodeId === 'teaching');

  if (teachingEntry && teachingEntry.minutes > 200) {
    const activeNodes = classified
      .filter((item) => item.nodeId !== 'teaching')
      .map((item) => item.nodeName)
      .join('、');
    const focusNode = maxNode.nodeId === 'teaching' ? activeNodes : maxNode.nodeName;

    return `今天教学记录约 ${Math.round(teachingEntry.minutes / 60)} 小时。除教学外，同日出现的节点是：${focusNode || '无'}。`;
  }

  if (classified.length >= 3) {
    return `今天记录覆盖 ${classified.length} 个节点，投入最多的是 ${maxNode.nodeName}。这些节点反映的是同一件事的不同面，还是几段相互独立的时间？`;
  }

  return null;
}

export function mockAnalyze(text, preferences = []) {
  const lower = text.toLowerCase();
  const classified = getPreferenceClassifications(text, preferences);
  const patterns = {
    'jp-input': [/海贼王|动漫|动画|日语.*看|日语.*听|日语.*读|nhk|日语播客|日语anki|日语.*复习/i, 25],
    'jp-output': [/日语.*说|日语.*写|日语.*口语|影子跟读|日语日记|日语.*录音/i, 20],
    'es-input': [/西语.*读|西语.*听|西语.*词|西班牙语.*读|西班牙语.*听|西语播客|西语卡片/i, 20],
    'es-output': [/西语.*说|西语.*写|西语.*口语|西语chunk|西语日记/i, 20],
    teaching: [/教.*课|上课|学生|雅思|dse|试卷|考题|解题|备课|课堂|讲解/i, 180],
    subtitle: [/字幕|ffmpeg|压制|翻译.*视频|烧录|srt/i, 45],
    reading: [/读书|看书|阅读|哲学|文学|方法论|一章|笔记/i, 40],
  };

  for (const [lineId, [regex, defaultMinutes]] of Object.entries(patterns)) {
    if (!regex.test(lower)) {
      continue;
    }

    const node = LEGACY_LINE_NODE_MAP[lineId];
    if (!node) {
      continue;
    }

    const minutes = extractMinutes(text, node.name, defaultMinutes);

    classified.push({
      lineId,
      lineName: node.name,
      nodeId: lineId,
      nodeName: node.name,
      nodePath: node.path,
      nodeStatus: 'active',
      color: node.color,
      minutes,
      minutesEstimationType: 'inferred',
      quality: 'normal',
      expAwarded: calculateExp(minutes),
      tags: node.tags.slice(0, 2),
      confidence: 0.62,
    });
  }

  return {
    classified,
    insight: buildInsight(classified),
  };
}

function getPreferenceClassifications(text, preferences) {
  const preference = findPreferenceMatch(text, preferences);
  if (!preference) {
    return [];
  }

  return [{
    lineId: preference.targetNodeId,
    lineName: preference.targetName,
    nodeId: preference.targetNodeId,
    nodeName: preference.targetName,
    nodePath: preference.targetPath,
    nodeStatus: 'active',
    color: preference.targetColor,
    minutes: 25,
    minutesEstimationType: 'inferred',
    quality: 'normal',
    expAwarded: calculateExp(25),
    tags: ['偏好规则'],
    confidence: 0.78,
  }];
}
