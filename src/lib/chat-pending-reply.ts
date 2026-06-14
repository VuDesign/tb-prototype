export type PendingReplyOutcome = "completed" | "cancelled";

type PendingEntry = {
  timerId: ReturnType<typeof setTimeout>;
  resolve: (outcome: PendingReplyOutcome) => void;
};

const pendingByChatId = new Map<string, PendingEntry>();

/** Clears any in-flight mock reply for this chat. */
export function cancelPendingReply(chatId: string): void {
  const entry = pendingByChatId.get(chatId);
  if (!entry) return;
  clearTimeout(entry.timerId);
  pendingByChatId.delete(chatId);
  entry.resolve("cancelled");
}

/** Waits for the mock delay or until {@link cancelPendingReply} is called. */
export function waitForReplyOrCancel(chatId: string, delayMs: number): Promise<PendingReplyOutcome> {
  cancelPendingReply(chatId);

  return new Promise((resolve) => {
    const timerId = setTimeout(() => {
      pendingByChatId.delete(chatId);
      resolve("completed");
    }, delayMs);

    pendingByChatId.set(chatId, { timerId, resolve });
  });
}
