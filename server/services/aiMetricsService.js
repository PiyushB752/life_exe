const logAIMetric = ({
  operation,
  provider,
  model,
  durationMs,
  success,
  tokenUsage = null,
  metadata = {},
  error = null,
}) => {
  const metric = {
    type: "AI_METRIC",
    timestamp: new Date().toISOString(),
    operation,
    provider,
    model: model || "unknown",
    durationMs: Math.max(0, Math.round(durationMs || 0)),
    success: Boolean(success),
    tokenUsage,
    metadata,
    ...(error ? { error: String(error).slice(0, 300) } : {}),
  };

  try {
    console.log(JSON.stringify(metric));
  } catch (loggingError) {
    console.error("[AI METRICS] Failed to write metric.");
  }
};

const extractTokenUsage = (usage) => {
  if (!usage || typeof usage !== "object") {
    return null;
  }

  const promptTokens =
    usage.prompt_tokens ??
    usage.promptTokenCount ??
    usage.input_tokens ??
    usage.inputTokenCount ??
    null;

  const completionTokens =
    usage.completion_tokens ??
    usage.candidatesTokenCount ??
    usage.output_tokens ??
    usage.outputTokenCount ??
    null;

  const totalTokens =
    usage.total_tokens ??
    usage.totalTokenCount ??
    null;

  if (
    promptTokens === null &&
    completionTokens === null &&
    totalTokens === null
  ) {
    return null;
  }

  return {
    promptTokens,
    completionTokens,
    totalTokens,
  };
};

module.exports = {
  logAIMetric,
  extractTokenUsage,
};