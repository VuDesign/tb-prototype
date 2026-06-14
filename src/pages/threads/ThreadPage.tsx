import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2, Plus } from "lucide-react";

import { CanvasCard } from "@/components/canvas/CanvasCard";
import { CanvasSurface } from "@/components/canvas/CanvasSurface";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { spacePath } from "@/lib/onboarding-routes";
import { getThreadDisplayTitle } from "@/lib/workspace-labels";

export default function ThreadPage() {
  const { projectId, spaceId, threadId } = useParams<{
    projectId: string;
    spaceId: string;
    threadId: string;
  }>();
  const { getProject, getSpace, getThread, getChatsForThread, createChat } = useWorkspace();

  const project = projectId ? getProject(projectId) : undefined;
  const space = spaceId ? getSpace(spaceId) : undefined;
  const thread = threadId ? getThread(threadId) : undefined;
  const chats = threadId ? getChatsForThread(threadId) : [];

  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);

  if (
    !project ||
    !space ||
    !thread ||
    !projectId ||
    !spaceId ||
    !threadId ||
    thread.spaceId !== spaceId ||
    thread.projectId !== projectId
  ) {
    return null;
  }

  const handleNewChat = async () => {
    if (isCreating) return;
    setIsCreating(true);
    setError(null);
    try {
      const chat = await createChat(projectId, spaceId, threadId);
      setActiveChatId(chat.id);
    } catch {
      setError("Could not create a chat. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-3.5rem-3rem)] flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to={spacePath(projectId, spaceId)}>
            <ArrowLeft />
            Back to {space.name}
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold">{getThreadDisplayTitle(thread)}</h1>
          <p className="truncate text-sm text-muted-foreground">
            {space.name} · {project.name}
          </p>
        </div>
        <Button onClick={handleNewChat} disabled={isCreating} size="sm">
          {isCreating ? (
            <>
              <Loader2 className="animate-spin" />
              Creating…
            </>
          ) : (
            <>
              <Plus />
              New chat
            </>
          )}
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <CanvasSurface className="flex-1">
        {chats.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
            <p className="max-w-md text-sm text-muted-foreground">
              This canvas has no chats yet. Each chat is a box on the canvas where you converse
              with AI using your project and space context.
            </p>
            <Button className="mt-4" onClick={handleNewChat} disabled={isCreating}>
              <Plus />
              Start a chat
            </Button>
          </div>
        ) : (
          chats.map((chat) => {
            const isActive = activeChatId === chat.id;
            return (
              <CanvasCard
                key={chat.id}
                variant="chat"
                title={chat.title}
                subtitle="AI conversation"
                style={{ left: chat.canvasX, top: chat.canvasY }}
                onClick={() => setActiveChatId(chat.id)}
                className={isActive ? "ring-2 ring-primary" : undefined}
              >
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    {isActive ? "Active chat" : "Click to focus"}
                  </p>
                  {isActive && (
                    <>
                      <Textarea
                        placeholder="Ask anything…"
                        rows={3}
                        className="resize-none text-sm"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <p className="text-[10px] text-muted-foreground">
                        MVP: messages are not sent yet. Project + space context apply to this chat.
                      </p>
                    </>
                  )}
                </div>
              </CanvasCard>
            );
          })
        )}
      </CanvasSurface>
    </div>
  );
}
