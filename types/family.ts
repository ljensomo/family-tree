export type Gender = 'male' | 'female' | 'non-binary' | 'other';

export type RelationshipType = 'parent' | 'child' | 'spouse' | 'sibling';

export type PartnershipStatus = 'current' | 'former' | 'widowed' | 'partner';

export interface PartnershipMeta {
  status: PartnershipStatus;
  label?: string;
}

export type HighlightCategory =
  | 'birthday'
  | 'anniversary'
  | 'graduation'
  | 'memorial'
  | 'milestone'
  | 'memory'
  | 'other';

export interface Highlight {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: HighlightCategory;
  description: string;
  photos?: string[]; // Local persistent URIs, data URIs, or remote URLs
  taggedMemberIds?: string[];
  createdAt: string;
}

export interface SocialLink {
  id: string;
  platform: string;
  urlOrHandle: string;
}

export interface Member {
  id: string;
  familyId: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  nickname?: string;
  gender: Gender;
  birthDate?: string; // YYYY-MM-DD
  deathDate?: string; // YYYY-MM-DD
  photoUri?: string;
  avatarColor?: string;
  phone?: string;
  email?: string;
  address?: string;
  socialLinks: SocialLink[];
  occupation?: string;
  bio?: string;
  medicalNotes?: string;
  trivia?: string;
  parentIds: string[];
  spouseIds: string[];
  spouseMeta?: Record<string, PartnershipMeta>;
  childIds: string[];
  siblingIds: string[];
  highlights: Highlight[];
  createdAt: string;
  updatedAt: string;
}

export interface Family {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppDatabase {
  version: number;
  userName: string;
  hasCompletedOnboarding?: boolean;
  families: Family[];
  members: Member[];
}

export interface MemberRelations {
  parents: Member[];
  spouses: Member[];
  children: Member[];
  siblings: Member[];
}

export interface UpcomingMilestone {
  id: string;
  familyId: string;
  familyName: string;
  memberId: string;
  memberName: string;
  title: string;
  date: string; // Original YYYY-MM-DD
  nextOccurrence: string; // YYYY-MM-DD
  daysUntil: number;
  category: HighlightCategory;
  yearsCount?: number;
  description?: string;
}
