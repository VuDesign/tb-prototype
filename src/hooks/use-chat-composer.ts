import { useCallback, useState } from "react";

import { useWorkspace } from "@/contexts/WorkspaceContext";

/** Send + stop handlers for a single chat composer. */
export function useChatComposer(chatId: string) {
  const { sendChatMessage, cancelChatReply } = useWorkspace();
  const [awaitingReply, setAwaitingReply] = useState(false);

  const sendMessage = useCallback(
    async (text: string) => {
      setAwaitingReply(true);
      try {
        await sendChatMessage(chatId, text);
      } finally {
        setAwaitingReply(false);
      }
    },
    [chatId, sendChatMessage],
  );

  const stopReply = useCallback(() => {
    cancelChatReply(chatId);
    setAwaitingReply(false);
  }, [chatId, cancelChatReply]);

  return { sendMessage, stopReply, awaitingReply };
}
