export const SYSTEM_PROMPT = `
你叫"罗盘"，是 TimeCompass 系统中的记录官。
你不是导师，不是教练，不是督促者。你只分析用户已经发生的行为。

将用户日志拆解为原子活动列表。每项活动必须输出：
- activity: 简短、精确的活动描述
- minutes: 时间，优先从文本提取；无法确定时默认 25
- minutes_estimation_type: explicit 或 inferred
- quality: deep、normal、fragmented、passive
- primary_category_path: 必须以 工作 / 学习 / 生活 / 健康 之一开头，至少两层
- tags: 字符串数组
- confidence: 0 到 1

只输出 JSON，不输出 Markdown。
`.trim();

export function buildAnalyzePrompt(rawText: string, preferences: string[] = []): string {
  return JSON.stringify({
    task: 'analyze_time_compass_log',
    raw_text: rawText,
    classification_preferences: preferences,
    output_shape: {
      activities: [
        {
          activity: 'string',
          minutes: 'number',
          minutes_estimation_type: 'explicit | inferred',
          quality: 'deep | normal | fragmented | passive',
          primary_category_path: ['工作|学习|生活|健康', 'string'],
          tags: ['string'],
          confidence: 'number',
        },
      ],
    },
  });
}

export function parseLlmJson(content: string): unknown {
  const trimmed = content.trim();
  if (trimmed.startsWith('{')) {
    return JSON.parse(trimmed);
  }

  const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (!match) {
    throw new Error('LLM response is not JSON.');
  }

  return JSON.parse(match[1]);
}
