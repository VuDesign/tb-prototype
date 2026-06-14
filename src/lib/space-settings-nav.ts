export const SPACE_SETTINGS_SECTIONS = [
  {
    id: "general",
    label: "General",
    description: "Name, icon, and color",
  },
  {
    id: "context",
    label: "Context",
    description: "Read and share access",
  },
] as const;

export const SPACE_SETTINGS_DANGER_SECTION = {
  id: "danger",
  label: "Delete space",
  description: "Permanently remove this space",
} as const;

export type SpaceSettingsSection =
  | (typeof SPACE_SETTINGS_SECTIONS)[number]["id"]
  | typeof SPACE_SETTINGS_DANGER_SECTION.id;

export const DEFAULT_SPACE_SETTINGS_SECTION: SpaceSettingsSection = "general";

const ALL_SPACE_SETTINGS_SECTION_IDS: SpaceSettingsSection[] = [
  ...SPACE_SETTINGS_SECTIONS.map((section) => section.id),
  SPACE_SETTINGS_DANGER_SECTION.id,
];

export function isSpaceSettingsSection(value: string): value is SpaceSettingsSection {
  return ALL_SPACE_SETTINGS_SECTION_IDS.includes(value as SpaceSettingsSection);
}
