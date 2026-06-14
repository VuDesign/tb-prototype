export type ProjectType =
  | "product"
  | "startup"
  | "book_story"
  | "research"
  | "personal_knowledgebase"
  | "other";

export type ContextItemType = "project_context";
export type ContextItemSource = "onboarding" | "user";
export type ContextItemStatus = "active";

export type CanvasStatus = "active";
export type ThreadStatus = "active";

export type WorkspaceUser = {
  id: string;
  email: string;
  name: string;
};

export type Project = {
  id: string;
  ownerUserId: string;
  name: string;
  description: string;
  type: ProjectType;
  mainGoal: string;
  createdAt: string;
  updatedAt: string;
};

export type ContextItem = {
  id: string;
  projectId: string;
  content: string;
  type: ContextItemType;
  source: ContextItemSource;
  status: ContextItemStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

/** A canvas page inside a space (sidebar item under a space). */
export type Canvas = {
  id: string;
  projectId: string;
  spaceId: string;
  createdBy: string;
  title: string;
  status: CanvasStatus;
  /** Position on the space world (px) when shown as a card. */
  canvasX: number;
  canvasY: number;
  createdAt: string;
  updatedAt: string;
};

export type Thread = {
  id: string;
  projectId: string;
  spaceId: string;
  canvasId: string;
  createdBy: string;
  title: string;
  status: ThreadStatus;
  /** When true, thread layout and chats are locked from canvas edits. */
  locked?: boolean;
  /** Layout anchor on the space canvas when the thread has no chats yet. */
  canvasX?: number;
  canvasY?: number;
  createdAt: string;
  updatedAt: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

export type Chat = {
  id: string;
  projectId: string;
  spaceId: string;
  threadId: string;
  createdBy: string;
  title: string;
  /** Conversation transcript (persisted in session storage). */
  messages?: ChatMessage[];
  /** Chat this was branched from; null for the root chat in a thread. */
  parentChatId: string | null;
  /** Excerpt from the parent message used to create this branch. */
  sourceExcerpt?: string;
  /** Unsent branch — removed if the user leaves without sending. */
  isDraft?: boolean;
  /** Prefill for the composer when branching from a message or selection. */
  draftComposerText?: string;
  /** Position on the space canvas (px). */
  canvasX: number;
  canvasY: number;
  /** Viewport size on canvas — typography stays fixed; message area grows. */
  canvasWidth: number;
  canvasHeight: number;
  /** User-marked important chat for quick recognition on the canvas. */
  isFavorite?: boolean;
  /** Optional AI- or user-authored summary; shown in expanded header when set. */
  summary?: string;
  createdAt: string;
  updatedAt: string;
};

export type SpaceType = "thread" | "document" | "component";

/** `project` = project-wide context; otherwise a space id. */
export type SpaceContextScope = "project" | string;

export type SpaceContextLevel = "none" | "summary" | "full";

/** Non-`none` access for a single scope (project or space id). */
export type SpaceContextGrant = {
  scope: SpaceContextScope;
  level: Exclude<SpaceContextLevel, "none">;
};

export type SpaceContextAccess = {
  /** Scopes that may read this space's context, and how much. */
  shareWith: SpaceContextGrant[];
  /** Scopes this space may read context from, and how much. */
  readFrom: SpaceContextGrant[];
};

export type Space = {
  id: string;
  projectId: string;
  name: string;
  isDefault: boolean;
  type?: SpaceType;
  /** Lucide icon key — see {@link SpaceIconId} in space-appearance. */
  icon?: string;
  /** Accent color key — see {@link SpaceIconColorId} in space-appearance. */
  color?: string;
  /** Optional background context for AI in this space. */
  description?: string;
  /** Who this space shares context with and whose context it can read. */
  contextAccess?: SpaceContextAccess;
  createdAt: string;
  updatedAt: string;
};

export type CreateSpaceInput = {
  name: string;
  type: SpaceType;
  icon: string;
  color: string;
  description?: string;
  contextAccess?: SpaceContextAccess;
};

export type UpdateSpaceInput = {
  name: string;
  icon: string;
  color: string;
  description?: string;
  contextAccess?: SpaceContextAccess;
};

export type DocumentNodeKind = "folder" | "document";

export type DocumentStatus = "draft" | "in_review" | "published" | "archived";

/** File or folder inside a document-type space. */
export type DocumentNode = {
  id: string;
  projectId: string;
  spaceId: string;
  /** `null` = root of the space tree. */
  parentId: string | null;
  name: string;
  kind: DocumentNodeKind;
  /** Markdown/plain text for document nodes. */
  content?: string;
  /** Auto-generated summary from document body. */
  summary?: string;
  tags?: string[];
  status?: DocumentStatus;
  createdAt: string;
  updatedAt: string;
};

export type OnboardingPhase = "intro" | "create_project" | "complete";

export type WorkspaceState = {
  user: WorkspaceUser | null;
  projects: Project[];
  contextItems: ContextItem[];
  canvases: Canvas[];
  threads: Thread[];
  chats: Chat[];
  spaces: Space[];
  documents: DocumentNode[];
  onboardingCompleted: boolean;
  onboardingPhase: OnboardingPhase;
  activeProjectId: string | null;
};

export type CreateProjectInput = {
  name: string;
  description: string;
  type: ProjectType;
  startingContext?: string;
};

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  product: "Product",
  startup: "Startup",
  book_story: "Book / Story",
  research: "Research",
  personal_knowledgebase: "Personal Knowledgebase",
  other: "Other",
};

export const PROJECT_TYPES: ProjectType[] = [
  "product",
  "startup",
  "book_story",
  "research",
  "personal_knowledgebase",
  "other",
];
