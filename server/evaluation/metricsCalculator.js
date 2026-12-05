function safeDivision(numerator, denominator) {
  if (denominator === 0) {
    return 0;
  }
  return numerator / denominator;
}

function calculateMetrics(counts) {
  const tp = Number(counts.truePositive || 0);
  const tn = Number(counts.trueNegative || 0);
  const fp = Number(counts.falsePositive || 0);
  const fn = Number(counts.falseNegative || 0);
  const total = tp + tn + fp + fn;
  const accuracy = safeDivision(tp + tn, total);
  const precision = safeDivision(tp, tp + fp);
  const recall = safeDivision(tp, tp + fn);
  const specificity = safeDivision(tn, tn + fp);
  const falsePositiveRate = safeDivision(fp, fp + tn);
  const falseNegativeRate = safeDivision(fn, fn + tp);
  const f1Score = safeDivision(2 * precision * recall, precision + recall);

  return {
    truePositive: tp,
    trueNegative: tn,
    falsePositive: fp,
    falseNegative: fn,
    accuracy: Number(accuracy.toFixed(4)),
    precision: Number(precision.toFixed(4)),
    recall: Number(recall.toFixed(4)),
    f1Score: Number(f1Score.toFixed(4)),
    specificity: Number(specificity.toFixed(4)),
    falsePositiveRate: Number(falsePositiveRate.toFixed(4)),
    falseNegativeRate: Number(falseNegativeRate.toFixed(4)),
  };
}

module.exports = { calculateMetrics };
