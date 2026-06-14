/** Focus the message textarea inside a canvas chat card. */
export function focusChatComposer(chatId: string): boolean {
  const card = document.querySelector(`[data-chat-card-id="${chatId}"]`);
  const textarea = card?.querySelector<HTMLTextAreaElement>(
    "[data-chat-composer] textarea",
  );
  if (!textarea) return false;

  textarea.focus({ preventScroll: true });
  const end = textarea.value.length;
  textarea.setSelectionRange(end, end);
  return true;
}
