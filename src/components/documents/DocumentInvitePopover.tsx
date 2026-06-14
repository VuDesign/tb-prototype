import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { UserPlus } from "lucide-react";

import {
  DocumentMemberRoleMenu,
  type DocumentMemberAccessRole,
  type DocumentMemberRole,
} from "@/components/documents/DocumentMemberRoleMenu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { cn } from "@/lib/utils";
import type { WorkspaceUser } from "@/types/workspace";

type DocumentMember = {
  id: string;
  name: string;
  email: string;
  role: DocumentMemberAccessRole;
  isYou?: boolean;
};

const POPOVER_WIDTH = 440;

const PROTOTYPE_MEMBERS: Omit<DocumentMember, "isYou">[] = [
  {
    id: "member-alex",
    name: "Alex Morgan",
    email: "alex@treadbase.local",
    role: "editor",
  },
  {
    id: "member-sam",
    name: "Sam Rivera",
    email: "sam@treadbase.local",
    role: "viewer",
  },
];

function memberInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

function buildMembers(user: WorkspaceUser): DocumentMember[] {
  return [
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: "owner",
      isYou: true,
    },
    ...PROTOTYPE_MEMBERS,
  ];
}

function parseInviteEmails(raw: string): string[] {
  return raw
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

function emailToName(email: string): string {
  const local = email.split("@")[0] ?? email;
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

type DocumentInvitePopoverProps = {
  documentName: string;
};

const FALLBACK_USER: WorkspaceUser = {
  id: "prototype-user",
  email: "you@treadbase.local",
  name: "Prototype User",
};

export function DocumentInvitePopover({ documentName }: DocumentInvitePopoverProps) {
  const { user } = useWorkspace();
  const currentUser = user ?? FALLBACK_USER;
  const [open, setOpen] = useState(false);
  const [popoverPosition, setPopoverPosition] = useState<{ top: number; left: number } | null>(
    null,
  );
  const [emails, setEmails] = useState("");
  const [inviteRole, setInviteRole] = useState<DocumentMemberRole>("editor");
  const [members, setMembers] = useState<DocumentMember[]>(() => buildMembers(currentUser));
  const triggerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMembers(buildMembers(currentUser));
  }, [currentUser.email, currentUser.id, currentUser.name]);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setPopoverPosition(null);
      return;
    }

    const updatePosition = () => {
      const trigger = triggerRef.current;
      const popover = popoverRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      const popoverHeight = popover?.offsetHeight ?? 360;
      const gap = 6;

      let top = rect.bottom + gap;
      if (top + popoverHeight > window.innerHeight - 8) {
        top = rect.top - popoverHeight - gap;
      }

      const left = Math.min(
        Math.max(8, rect.right - POPOVER_WIDTH),
        window.innerWidth - POPOVER_WIDTH - 8,
      );

      setPopoverPosition({ top, left });
    };

    updatePosition();
    const frame = requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, members.length]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: globalThis.PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      if (target instanceof Element && target.closest("[data-document-member-role-menu]")) return;
      setOpen(false);
    };

    window.addEventListener("pointerdown", handlePointerDown, true);
    return () => window.removeEventListener("pointerdown", handlePointerDown, true);
  }, [open]);

  useEffect(() => {
    if (!open) {
      setEmails("");
      setInviteRole("editor");
    }
  }, [open]);

  const memberEmails = useMemo(
    () => new Set(members.map((member) => member.email.toLowerCase())),
    [members],
  );

  const actorRole = useMemo(
    () => members.find((member) => member.isYou)?.role ?? "viewer",
    [members],
  );

  const canManageInvites =
    actorRole === "owner" || actorRole === "admin" || actorRole === "editor";

  const handleRemoveMember = (memberId: string) => {
    setMembers((current) => current.filter((member) => member.id !== memberId));
  };

  const handleRoleChange = (memberId: string, role: DocumentMemberRole) => {
    setMembers((current) =>
      current.map((member) => (member.id === memberId ? { ...member, role } : member)),
    );
  };

  const handleInvite = () => {
    const parsed = parseInviteEmails(emails);
    if (parsed.length === 0) return;

    const nextMembers = [...members];
    for (const email of parsed) {
      if (memberEmails.has(email)) continue;
      nextMembers.push({
        id: `invite-${email}`,
        name: emailToName(email),
        email,
        role: inviteRole,
      });
    }

    setMembers(nextMembers);
    setEmails("");
  };

  return (
    <div ref={triggerRef} className="relative shrink-0">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-7 gap-1.5 px-2.5 text-xs"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((current) => !current)}
      >
        <UserPlus className="size-3.5" aria-hidden />
        Invite
      </Button>
      {open
        ? createPortal(
            <div
              ref={popoverRef}
              role="dialog"
              aria-label="Invite people to document"
              className={cn(
                "fixed z-[200] w-[440px] rounded-lg border bg-popover p-4 text-popover-foreground shadow-md",
                !popoverPosition && "invisible",
              )}
              style={
                popoverPosition
                  ? { top: popoverPosition.top, left: popoverPosition.left, width: POPOVER_WIDTH }
                  : { top: 0, left: 0, width: POPOVER_WIDTH }
              }
              onPointerDown={(event) => event.stopPropagation()}
            >
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">Share document</p>
                <p className="text-xs text-muted-foreground">
                  Invite people to{" "}
                  <span className="font-medium text-foreground">{documentName}</span>
                </p>
              </div>

              {canManageInvites ? (
                <div className="mt-3 space-y-2">
                  <p className="text-xs font-medium text-foreground">Invite people</p>
                  <Input
                    type="email"
                    value={emails}
                    onChange={(event) => setEmails(event.target.value)}
                    placeholder="name@company.com"
                    autoComplete="off"
                    className="h-8 text-sm"
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleInvite();
                      }
                    }}
                  />
                  <div className="flex items-center gap-2">
                    <Select
                      value={inviteRole}
                      onValueChange={(value) => setInviteRole(value as DocumentMemberRole)}
                    >
                      <SelectTrigger className="h-8 flex-1 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="viewer">View</SelectItem>
                        <SelectItem value="editor">Edit</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      size="sm"
                      className="h-8 shrink-0 px-3 text-xs"
                      onClick={handleInvite}
                      disabled={!emails.trim()}
                    >
                      Invite
                    </Button>
                  </div>
                </div>
              ) : null}

              <div className="my-3 border-t border-border/80" />

              <div className="space-y-2">
                <p className="text-xs font-medium text-foreground">People with access</p>
                <ul className="max-h-44 space-y-3 overflow-y-auto">
                  {members.map((member) => (
                    <li
                      key={member.id}
                      className="group/member flex items-center gap-2.5 rounded-md p-2 transition-colors hover:bg-muted/50"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-foreground">
                        {memberInitials(member.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium leading-tight text-foreground">
                          {member.name}
                          {member.isYou ? (
                            <span className="font-normal text-muted-foreground"> (you)</span>
                          ) : null}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                      </div>
                      <DocumentMemberRoleMenu
                        memberId={member.id}
                        memberName={member.name}
                        role={member.role}
                        actorRole={actorRole}
                        onRoleChange={handleRoleChange}
                        onRemove={handleRemoveMember}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
