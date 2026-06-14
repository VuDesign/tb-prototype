import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export type DocumentMemberRole = "viewer" | "editor" | "admin";

export type DocumentMemberAccessRole = DocumentMemberRole | "owner";

const ROLE_OPTIONS: { value: DocumentMemberRole; label: string }[] = [
  { value: "viewer", label: "View" },
  { value: "editor", label: "Edit" },
  { value: "admin", label: "Admin" },
];

export function memberRoleLabel(role: DocumentMemberAccessRole): string {
  switch (role) {
    case "owner":
    case "admin":
      return "Admin";
    case "editor":
      return "Edit";
    case "viewer":
      return "View";
  }
}

export function canManageMember(
  actorRole: DocumentMemberAccessRole,
  targetRole: DocumentMemberAccessRole,
): boolean {
  if (targetRole === "owner") return false;
  if (actorRole === "owner" || actorRole === "admin") return true;
  if (actorRole === "editor" && targetRole === "viewer") return true;
  return false;
}

function assignableRoles(actorRole: DocumentMemberAccessRole): DocumentMemberRole[] {
  if (actorRole === "owner" || actorRole === "admin") {
    return ["viewer", "editor", "admin"];
  }
  if (actorRole === "editor") {
    return ["viewer", "editor"];
  }
  return [];
}

type DocumentMemberRoleMenuProps = {
  memberId: string;
  memberName: string;
  role: DocumentMemberAccessRole;
  actorRole: DocumentMemberAccessRole;
  onRoleChange: (memberId: string, role: DocumentMemberRole) => void;
  onRemove: (memberId: string) => void;
};

const MENU_MIN_WIDTH = 128;

export function DocumentMemberRoleMenu({
  memberId,
  memberName,
  role,
  actorRole,
  onRoleChange,
  onRemove,
}: DocumentMemberRoleMenuProps) {
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const manageable = canManageMember(actorRole, role);
  const roles = assignableRoles(actorRole);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setMenuPosition(null);
      return;
    }

    const updatePosition = () => {
      const trigger = triggerRef.current;
      const menu = menuRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      const menuHeight = menu?.offsetHeight ?? 140;
      const menuWidth = menu?.offsetWidth ?? MENU_MIN_WIDTH;
      const gap = 4;

      let top = rect.bottom + gap;
      if (top + menuHeight > window.innerHeight - 8) {
        top = rect.top - menuHeight - gap;
      }

      const left = Math.min(
        Math.max(8, rect.right - menuWidth),
        window.innerWidth - menuWidth - 8,
      );

      setMenuPosition({ top, left });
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
  }, [open, roles.length]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: globalThis.PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    window.addEventListener("pointerdown", handlePointerDown, true);
    return () => window.removeEventListener("pointerdown", handlePointerDown, true);
  }, [open]);

  if (!manageable) {
    return (
      <span className="min-w-[4.5rem] text-right text-xs text-muted-foreground">
        {memberRoleLabel(role)}
      </span>
    );
  }

  return (
    <div ref={triggerRef} className="shrink-0" data-document-member-role-menu>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Change access for ${memberName}`}
        aria-expanded={open}
        aria-haspopup="menu"
        className="h-7 min-w-[4.5rem] gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((current) => !current);
        }}
      >
        <span>{memberRoleLabel(role)}</span>
        <ChevronDown className="size-3 shrink-0 opacity-60" aria-hidden />
      </Button>
      {open
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              data-document-member-role-menu
              className={cn(
                "fixed z-[220] min-w-[8rem] rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
                !menuPosition && "invisible",
              )}
              style={
                menuPosition
                  ? { top: menuPosition.top, left: menuPosition.left }
                  : { top: 0, left: 0 }
              }
              onPointerDown={(event) => event.stopPropagation()}
            >
              {roles.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="menuitemradio"
                  aria-checked={role === option}
                  className={cn(
                    "flex w-full items-center rounded-sm px-2 py-1.5 text-left text-xs hover:bg-accent hover:text-accent-foreground",
                    role === option && "bg-accent/60 font-medium text-foreground",
                  )}
                  onClick={(event) => {
                    event.stopPropagation();
                    onRoleChange(memberId, option);
                    setOpen(false);
                  }}
                >
                  {ROLE_OPTIONS.find((item) => item.value === option)?.label}
                </button>
              ))}
              <Separator className="my-1" />
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center rounded-sm px-2 py-1.5 text-left text-xs text-destructive hover:bg-destructive/10"
                onClick={(event) => {
                  event.stopPropagation();
                  onRemove(memberId);
                  setOpen(false);
                }}
              >
                Remove
              </button>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
