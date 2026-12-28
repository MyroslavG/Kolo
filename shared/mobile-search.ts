export type DirectoryHit = {
  businessId: string;
  reason: "name" | "keyword" | "content" | "category" | "description" | "typo" | "match";
  score: number;
  evidence?: string;
};

export type MobileDirectoryAnswer = {
  status: "results" | "location" | "clarify";
  matches: DirectoryHit[];
  suggestions: DirectoryHit[];
  place: string;
  subject: string;
  canSearchGoogle?: boolean;
};

export type GroundedAnswer =
  | { status: "error" | "unverified" }
  | { status: "empty"; suggestions: string }
  | { status: "found"; suggestions: string; results: { text: string; sources: { href: string; label: string }[] }[] };
