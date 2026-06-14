import {
  getDemoMessagesForBranchedChat,
  getDemoMessagesForChat,
  type DemoChatMessage,
} from "@/lib/demo-chat-messages";
import type { Chat, ChatMessage } from "@/types/workspace";

export const MOCK_REPLY_DELAY_MS = 700;

const MOCK_ASSISTANT_REPLIES = [
  "Good direction. Name the concrete stakes for the protagonist in one sentence, then show one moment where those stakes press on a small choice — what to pack, who to call, which door to open.\n\nIf the scene still feels thin, the gap is usually specificity: replace a general emotion with a physical action the character can't take back.",
  "Here is a tighter read of your draft:\n\n- Keep the emotional beat in the first paragraph.\n- Cut or fold the exposition in the second line into dialogue or gesture.\n- End on an image, not an explanation.\n\nThe revision doesn't need more words — it needs one clear turn the reader can feel.",
  "Consider branching this into a follow-up chat if you want to explore an alternate tone. Same plot beat, different temperature: restrained, volatile, or wry.\n\nA branch works well when you have a passage you like but aren't sure whether it's the right register for the rest of the chapter.",
  "That works as a scene seed. Before you expand it, answer three questions:\n\n1. What does the character want in the scene?\n2. What blocks them?\n3. What do they do instead of getting what they want?\n\nIf you can answer all three, you have enough to draft the full beat.",
  "I'd anchor this in sensory detail — one image per paragraph that makes the conflict feel immediate. Cold metal, stale air, the pause before someone says a name wrong.\n\nPlain prose is fine here. Let the images carry the tension rather than naming it.",
  "Summary should reflect the whole conversation, not only the latest exchange. Pull from the user's goal, the options you discussed, and any decisions still open.\n\nFor a short summary: one sentence on intent, one on progress, one on what's next.",
];

function nowIso(): string {
  return new Date().toISOString();
}

function toChatMessage(demo: DemoChatMessage): ChatMessage {
  return {
    id: demo.id.startsWith("demo-") ? crypto.randomUUID() : demo.id,
    role: demo.role,
    content: demo.content,
    createdAt: nowIso(),
  };
}

export function createChatMessage(
  role: ChatMessage["role"],
  content: string,
): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role,
    content,
    createdAt: nowIso(),
  };
}

export function pickMockAssistantReply(): string {
  const index = Math.floor(Math.random() * MOCK_ASSISTANT_REPLIES.length);
  return MOCK_ASSISTANT_REPLIES[index] ?? MOCK_ASSISTANT_REPLIES[0];
}

/** Initial transcript for a newly created chat card. */
export function seedMessagesForNewChat(
  layoutIndex: number,
  options?: { sourceExcerpt?: string; empty?: boolean },
): ChatMessage[] {
  if (options?.empty) {
    return [
      createChatMessage(
        "assistant",
        "Send a message to start this chat. Everything stays in your browser for this prototype.",
      ),
    ];
  }

  const demo = options?.sourceExcerpt
    ? getDemoMessagesForBranchedChat(options.sourceExcerpt)
    : getDemoMessagesForChat(layoutIndex);

  return demo.map(toChatMessage);
}

function hasPersistedTranscript(chat: Chat): boolean {
  return Array.isArray(chat.messages);
}

/** Base transcript before appending a new message — never re-seeds demo content once stored. */
export function getMessagesForPersistence(chat: Chat, layoutIndex: number): ChatMessage[] {
  if (hasPersistedTranscript(chat)) {
    return chat.messages ?? [];
  }
  return seedMessagesForNewChat(layoutIndex, {
    sourceExcerpt: chat.sourceExcerpt,
  });
}

/** Messages to render — persisted on the chat, or demo seed for legacy cards. */
export function getChatMessagesForDisplay(chat: Chat, layoutIndex: number): ChatMessage[] {
  if (chat.isDraft) {
    return chat.messages ?? [];
  }
  if (hasPersistedTranscript(chat)) {
    return chat.messages ?? [];
  }
  return seedMessagesForNewChat(layoutIndex, {
    sourceExcerpt: chat.sourceExcerpt,
  });
}

export function appendMessage(chat: Chat, message: ChatMessage): Chat {
  const existing = chat.messages ?? [];
  return {
    ...chat,
    messages: [...existing, message],
    updatedAt: nowIso(),
  };
}
