export type DemoChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type DemoTurn = {
  role: "user" | "assistant";
  content: string;
};

const CHAT_CONVERSATIONS: DemoTurn[][] = [
  [
    {
      role: "user",
      content:
        "What should we explore first in this space? I want the thread to feel grounded but not slow.",
    },
    {
      role: "assistant",
      content:
        "Start with the core conflict and who changes by the end of the chapter. A strong opening doesn't need more plot — it needs a clear pressure on one decision.\n\nAsk: what does the protagonist stand to lose in the first ten pages if they do nothing? Name that stake in plain language, then let every scene either sharpen it or complicate the escape route.",
    },
    {
      role: "user",
      content: "Can you give me three concrete scene beats for the opening?",
    },
    {
      role: "assistant",
      content:
        "Opening beats — station arrival thread:\n\n1. Arrival at the station — wrong platform, right anxiety. She scans faces that aren't looking for her.\n2. Mistaken identity — someone calls a name that isn't hers, but the story they expect fits too well.\n3. The letter — handed over in public, unread until she's alone; the first line reopens a past she thought she'd outrun.\n\nKeep each beat to one dominant sensory image. Sound for the station, touch for the letter, silence for the moment she understands what it means.",
    },
  ],
  [
    {
      role: "user",
      content: "Summarize the protagonist's motivation in one sentence, then unpack it a bit.",
    },
    {
      role: "assistant",
      content:
        "She wants belonging without giving up the freedom she learned on the road.\n\nThat tension is doing double duty: belonging pulls her toward roots, obligation, and being known; freedom pulls her toward motion, anonymity, and self-definition. The story works when every offer of home asks her to trade something she isn't willing to name yet.\n\nTry writing one scene where belonging wins on paper and freedom wins in her body — she says yes while already planning the exit.",
    },
  ],
  [
    {
      role: "user",
      content: "Tone check: is this too formal?",
    },
    {
      role: "assistant",
      content:
        "Slightly formal, yes — but the formality might be character voice rather than a draft problem.\n\nQuick fixes if you want it looser:\n- Shorten sentences above twenty words.\n- Swap abstract nouns (resolution, significance) for verbs and objects.\n- Add one sensory detail per paragraph — temperature, texture, a specific sound.\n\nIf the narrator is educated or guarded, keep some formality and vary rhythm instead of flattening the voice.",
    },
  ],
  [
    {
      role: "user",
      content: "Help me draft a closing line for this thread — something that lands quiet, not clever.",
    },
    {
      role: "assistant",
      content:
        "The platform lights dimmed, but the question she carried was brighter than before.\n\nAlternate options with the same weight:\n\n- She folded the letter once and walked toward a platform that wasn't on any schedule.\n- Home was still a word other people used; she had only the next platform and the weight in her coat.\n\nPick the line that leaves the largest question unanswered. Endings land when the reader feels the next scene already starting off-page.",
    },
    {
      role: "user",
      content: "What should the sequel thread pick up from here?",
    },
    {
      role: "assistant",
      content:
        "Pick up on the unanswered question, not the plot machinery.\n\nThread two could open 48 hours later with her still holding the letter's implication — who sent it, what they want, whether 'belonging' is bait. Let the first reply in the new chat restate that question in her words so the branch feels continuous.\n\nSummary should be out of the whole conversation, not just your last message.",
    },
  ],
  [
    {
      role: "user",
      content: "I need a pass on the antagonist — they feel flat so far.",
    },
    {
      role: "assistant",
      content:
        "Flat antagonists are usually under-motivated, not under-written. Give them a want that makes sense without the protagonist in the room.\n\nTry this structure:\n\n**What they want** — control of the station ledger, or the family name, or one specific person's silence.\n**What they fear** — exposure, irrelevance, becoming their parent.\n**What they believe** — the sentence they'd say at 2 a.m. to justify the worst thing they've done.\n\nWrite one paragraph from their POV that never mentions the hero. If it still feels thin, the gap is stakes, not adjectives.",
    },
  ],
];

export function getDemoMessagesForChat(chatIndex: number): DemoChatMessage[] {
  const turns = CHAT_CONVERSATIONS[chatIndex % CHAT_CONVERSATIONS.length] ?? CHAT_CONVERSATIONS[0];
  return turns.map((turn, i) => ({
    id: `demo-${chatIndex}-${i}`,
    role: turn.role,
    content: turn.content,
  }));
}

export function getDemoMessagesForBranchedChat(sourceExcerpt: string): DemoChatMessage[] {
  const quote =
    sourceExcerpt.length > 120 ? `${sourceExcerpt.slice(0, 117)}…` : sourceExcerpt;
  return [
    {
      id: "branch-ref",
      role: "user",
      content: `Branched from: “${quote}”`,
    },
    {
      id: "branch-reply",
      role: "assistant",
      content:
        "Continuing from that selection — here's how I'd develop it:\n\nFirst, restate the idea in your own words so the branch has a clear spine. Then pick one angle to push:\n\n- **Tone** — same beat, different emotional temperature.\n- **Structure** — break the passage into beats or reorder for surprise.\n- **Implication** — what happens if the opposite of this line is true?\n\nTell me which angle you want and we'll build the next paragraph from there.",
    },
  ];
}
