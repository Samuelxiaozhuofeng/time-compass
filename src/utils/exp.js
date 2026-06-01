export const QUALITY_MULTIPLIERS = {
  deep: 1.5,
  normal: 1,
  fragmented: 0.75,
  passive: 0.5,
};

export function calculateExp(minutes, quality = 'normal') {
  return Math.round(minutes * (QUALITY_MULTIPLIERS[quality] || QUALITY_MULTIPLIERS.normal));
}

export function getStage(totalExp = 0, status = 'active') {
  if (status === 'dormant') {
    return '休眠';
  }

  if (status === 'pending') {
    return '待确认';
  }

  if (totalExp >= 2000) {
    return '精通';
  }

  if (totalExp >= 500) {
    return '茁壮';
  }

  if (totalExp >= 100) {
    return '生长';
  }

  return '萌芽';
}

export function getQualityLabel(quality = 'normal') {
  const labels = {
    deep: '深度',
    normal: '普通',
    fragmented: '碎片',
    passive: '被动',
  };

  return labels[quality] || labels.normal;
}
