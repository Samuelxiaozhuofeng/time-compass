function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '');
}

function extractMinutes(text, lineName, defaultMinutes) {
  const timePattern = new RegExp(
    `(${escapeRegExp(lineName)})[^\\d]*(\\d+)\\s*(分钟|min|小时|h)`,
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
    return '没有检测到明确的能力线投入。今天主要是休息、事务还是深度工作难以归类？可以试着描述得更具体一些，比如读了什么、练了什么。';
  }

  if (classified.every((item) => item.minutes >= 60)) {
    return '今天投入比较均衡，多条线都有覆盖。注意长期来看，每个阶段聚焦1-2条主线的效果通常比均匀铺开更好。';
  }

  const maxLine = classified.reduce((a, b) => (a.minutes > b.minutes ? a : b));
  const teachingEntry = classified.find((item) => item.lineId === 'teaching');

  if (teachingEntry && teachingEntry.minutes > 200) {
    const activeLines = classified
      .filter((item) => item.lineId !== 'teaching')
      .map((item) => item.lineName)
      .join('、');
    const focusLine = maxLine.lineId === 'teaching' ? activeLines : maxLine.lineName;

    return `今天教学占据了大量时间（${Math.round(teachingEntry.minutes / 60)}小时+）。教学是你的收入主线，这本身没问题。但注意主动线（${focusLine}）是否在间隙中被挤压——一天6小时教学后，晚上还剩下多少认知资源？`;
  }

  if (classified.length >= 3) {
    return `今天在${classified.map((item) => item.lineName).join('、')}等${classified.length}条线上有投入。${maxLine.lineName}投入最多。回顾一下：这些投入是主动选择的，还是惯性使然？`;
  }

  return null;
}

export function mockAnalyze(text, lines) {
  const lower = text.toLowerCase();
  const classified = [];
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

    const line = lines.find((item) => item.id === lineId);
    if (!line) {
      continue;
    }

    classified.push({
      lineId,
      lineName: line.name,
      color: line.color,
      minutes: extractMinutes(text, line.name, defaultMinutes),
      tags: line.atoms.slice(0, 2),
    });
  }

  return {
    classified,
    insight: buildInsight(classified),
  };
}
