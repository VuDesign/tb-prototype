export type DeleteTarget = {
  id: string;
  name: string;
  kind: "folder" | "document";
  childCount: number;
};
