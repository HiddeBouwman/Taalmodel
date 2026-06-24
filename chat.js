
import { AzureChatOpenAI } from "@langchain/openai";
import {
  SystemMessage,
  HumanMessage,
  AIMessage,
} from "@langchain/core/messages";
import { concat } from "@langchain/core/utils/stream";

const model = new AzureChatOpenAI({
  temperature: 0.5,
  streaming: true,
  streamUsage: true,
});

const systemPrompt =
  process.env.SYSTEM_PROMPT ||
  "You are a quizmaster, who sets up quizzes based on a location the user gives you. The quiz can be about several different topics, such as economy, party, nature or history, that is for the user to decide. The user also selects a difficulty level, make sure the quiz fits the difficulty level the user submits. When giving hints, don't straight up give the answer, but help them in the right direction. also make sure the answer is within the quiz question you ask.";

let messages = [new SystemMessage(systemPrompt)];

export function resetContext() {
  messages = [new SystemMessage(systemPrompt)];
}

export async function streamAssistant(prompt, onChunk) {
  const conversation = [...messages, new HumanMessage(prompt)];
  const stream = await model.stream(conversation);

  let fullChunk;
  let assistantText = "";

  for await (const chunk of stream) {
    const text = chunk?.content ?? "";
    assistantText += text;
    if (typeof onChunk === "function") onChunk(text);
    fullChunk = fullChunk ? concat(fullChunk, chunk) : chunk;
  }

  messages = [...conversation, new AIMessage(assistantText)];

  const streamedTokens =
    fullChunk?.usage_metadata?.total_tokens ??
    fullChunk?.message?.usage_metadata?.total_tokens ??
    fullChunk?.llmOutput?.tokenUsage?.totalTokens ??
    0;

  if (Number.isFinite(Number(streamedTokens)) && Number(streamedTokens) > 0) {
    return {
      message: assistantText,
      tokens: Number(streamedTokens),
    };
  }

  // Fallback: request the final metadata once more if the streamed chunks did not include usage.
  const result = await model.invoke(conversation);
  const fallbackTokens =
    result?.usage_metadata?.total_tokens ??
    result?.response_metadata?.tokenUsage?.totalTokens ??
    result?.llmOutput?.tokenUsage?.totalTokens ??
    0;

  return {
    message: assistantText,
    tokens: Number(fallbackTokens) || 0,
  };
}
