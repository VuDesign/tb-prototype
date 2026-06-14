import { createInitialSpacesForProject } from "@/services/space-service";
import type { ContextItemSource, CreateProjectInput, ContextItem, Project, Space } from "@/types/workspace";

const MOCK_DELAY_MS = 600;
const MAX_NAME_LENGTH = 120;
const MAX_CONTEXT_LENGTH = 10000;

export class ProjectValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectValidationError";
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nowIso(): string {
  return new Date().toISOString();
}

export function validateCreateProjectInput(input: CreateProjectInput): void {
  const name = input.name.trim();
  if (!name) {
    throw new ProjectValidationError("Project name is required.");
  }
  if (name.length > MAX_NAME_LENGTH) {
    throw new ProjectValidationError(`Project name must be ${MAX_NAME_LENGTH} characters or fewer.`);
  }
  const context = input.startingContext?.trim() ?? "";
  if (context.length > MAX_CONTEXT_LENGTH) {
    throw new ProjectValidationError(`Starting context must be ${MAX_CONTEXT_LENGTH} characters or fewer.`);
  }
}

export type CreateProjectResult = {
  project: Project;
  spaces: Space[];
  contextItem: ContextItem | null;
};

export async function createProjectWithContext(
  input: CreateProjectInput,
  ownerUserId: string,
  contextSource: ContextItemSource = "user",
): Promise<CreateProjectResult> {
  validateCreateProjectInput(input);
  await delay(MOCK_DELAY_MS);

  const timestamp = nowIso();
  const project: Project = {
    id: crypto.randomUUID(),
    ownerUserId,
    name: input.name.trim(),
    description: input.description.trim(),
    type: input.type,
    mainGoal: "",
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  const contextText = input.startingContext?.trim() ?? "";
  let contextItem: ContextItem | null = null;

  if (contextText) {
    contextItem = {
      id: crypto.randomUUID(),
      projectId: project.id,
      content: contextText,
      type: "project_context",
      source: contextSource,
      status: "active",
      createdBy: ownerUserId,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  }

  const spaces = createInitialSpacesForProject(project.id, project.type);

  return { project, spaces, contextItem };
}
