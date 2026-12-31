import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import {
  AppDatabase,
  Family,
  Gender,
  Highlight,
  HighlightCategory,
  Member,
  PartnershipMeta,
  RelationshipType,
  SocialLink,
} from '@/types/family';
import { AVATAR_PALETTE } from '@/utils/constants';
import { generateId, loadDatabase, saveDatabase } from '@/utils/storage';
import {
  linkMemberRelationship,
  removeMemberFromGraph,
  unlinkMemberRelationship,
  updatePartnershipStatusInGraph,
} from '@/utils/treeHelpers';

export interface MemberInput {
  familyId: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  nickname?: string;
  gender: Gender;
  birthDate?: string;
  deathDate?: string;
  photoUri?: string;
  avatarColor?: string;
  phone?: string;
  email?: string;
  address?: string;
  socialLinks?: SocialLink[];
  occupation?: string;
  bio?: string;
  medicalNotes?: string;
  trivia?: string;
}

export interface HighlightInput {
  title: string;
  date: string;
  category: HighlightCategory;
  description: string;
  photos?: string[];
  taggedMemberIds?: string[];
}

interface FamilyContextValue {
  isLoading: boolean;
  userName: string;
  hasCompletedOnboarding: boolean;
  families: Family[];
  members: Member[];
  setUserName: (name: string) => void;
  addFamily: (input: { name: string; description: string }) => Family;
  updateFamily: (familyId: string, patch: { name: string; description: string }) => void;
  deleteFamily: (familyId: string) => void;
  addMember: (
    input: MemberInput,
    initialLink?: { relatedMemberId: string; relation: RelationshipType }
  ) => { member: Member; error?: string };
  updateMember: (memberId: string, patch: Partial<MemberInput>) => void;
  deleteMember: (memberId: string) => void;
  linkRelationship: (
    sourceId: string,
    targetId: string,
    relation: RelationshipType
  ) => { ok: boolean; error?: string };
  unlinkRelationship: (
    sourceId: string,
    targetId: string,
    relation: RelationshipType
  ) => void;
  updatePartnershipMeta: (
    memberAId: string,
    memberBId: string,
    meta: PartnershipMeta
  ) => void;
  addHighlight: (memberId: string, input: HighlightInput) => Highlight | null;
  updateHighlight: (
    memberId: string,
    highlightId: string,
    patch: HighlightInput
  ) => void;
  deleteHighlight: (memberId: string, highlightId: string) => void;
}

const FamilyContext = createContext<FamilyContextValue | null>(null);

function createEmptyDatabase(): AppDatabase {
  return {
    version: 2,
    userName: '',
    hasCompletedOnboarding: false,
    families: [],
    members: [],
  };
}

export function FamilyProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<AppDatabase>(() => createEmptyDatabase());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const existing = await loadDatabase();
      if (!active) return;
      if (existing && Array.isArray(existing.families) && Array.isArray(existing.members)) {
        const storedName = (existing.userName ?? '').trim();
        setDb({
          version: existing.version ?? 2,
          userName: storedName,
          hasCompletedOnboarding: Boolean(existing.hasCompletedOnboarding && storedName),
          families: existing.families,
          members: existing.members.map((m) => ({
            ...m,
            socialLinks: m.socialLinks ?? [],
            parentIds: m.parentIds ?? [],
            spouseIds: m.spouseIds ?? [],
            childIds: m.childIds ?? [],
            siblingIds: m.siblingIds ?? [],
            highlights: m.highlights ?? [],
          })),
        });
      } else {
        const emptyDb = createEmptyDatabase();
        setDb(emptyDb);
        await saveDatabase(emptyDb);
      }
      setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const commit = useCallback((updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      void saveDatabase(next);
      return next;
    });
  }, []);

  const setUserName = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      commit((prev) => ({
        ...prev,
        userName: trimmed,
        hasCompletedOnboarding: true,
      }));
    },
    [commit]
  );

  const addFamily = useCallback(
    (input: { name: string; description: string }): Family => {
      const now = new Date().toISOString();
      const family: Family = {
        id: generateId('fam'),
        name: input.name.trim(),
        description: input.description.trim(),
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => ({
        ...prev,
        families: [family, ...prev.families],
      }));
      return family;
    },
    [commit]
  );

  const updateFamily = useCallback(
    (familyId: string, patch: { name: string; description: string }) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        families: prev.families.map((f) =>
          f.id === familyId
            ? {
                ...f,
                name: patch.name.trim(),
                description: patch.description.trim(),
                updatedAt: now,
              }
            : f
        ),
      }));
    },
    [commit]
  );

  const deleteFamily = useCallback(
    (familyId: string) => {
      commit((prev) => ({
        ...prev,
        families: prev.families.filter((f) => f.id !== familyId),
        members: prev.members.filter((m) => m.familyId !== familyId),
      }));
    },
    [commit]
  );

  const addMember = useCallback(
    (
      input: MemberInput,
      initialLink?: { relatedMemberId: string; relation: RelationshipType }
    ): { member: Member; error?: string } => {
      const now = new Date().toISOString();
      const colorIndex = Math.floor(Math.random() * AVATAR_PALETTE.length);
      const newMember: Member = {
        id: generateId('mem'),
        familyId: input.familyId,
        firstName: input.firstName.trim(),
        middleName: input.middleName?.trim() || undefined,
        lastName: input.lastName.trim(),
        nickname: input.nickname?.trim() || undefined,
        gender: input.gender,
        birthDate: input.birthDate?.trim() || undefined,
        deathDate: input.deathDate?.trim() || undefined,
        photoUri: input.photoUri?.trim() || undefined,
        avatarColor: input.avatarColor || AVATAR_PALETTE[colorIndex],
        phone: input.phone?.trim() || undefined,
        email: input.email?.trim() || undefined,
        address: input.address?.trim() || undefined,
        socialLinks: input.socialLinks ?? [],
        occupation: input.occupation?.trim() || undefined,
        bio: input.bio?.trim() || undefined,
        medicalNotes: input.medicalNotes?.trim() || undefined,
        trivia: input.trivia?.trim() || undefined,
        parentIds: [],
        spouseIds: [],
        childIds: [],
        siblingIds: [],
        highlights: [],
        createdAt: now,
        updatedAt: now,
      };

      let linkError: string | undefined;
      commit((prev) => {
        let nextMembers = [...prev.members, newMember];
        if (initialLink) {
          // initialLink.relation is what the NEW member is to relatedMemberId,
          // OR what relatedMemberId is to newMember — we document:
          // `linkMemberRelationship(members, relatedMemberId, newMember.id, initialLink.relation)`
          // where relation describes what `newMember` is to `relatedMemberId`.
          const linked = linkMemberRelationship(
            nextMembers,
            initialLink.relatedMemberId,
            newMember.id,
            initialLink.relation
          );
          if (linked.error) {
            linkError = linked.error;
          } else {
            nextMembers = linked.members;
          }
        }
        return { ...prev, members: nextMembers };
      });

      return { member: newMember, error: linkError };
    },
    [commit]
  );

  const updateMember = useCallback(
    (memberId: string, patch: Partial<MemberInput>) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        members: prev.members.map((m) => {
          if (m.id !== memberId) return m;
          return {
            ...m,
            firstName: patch.firstName !== undefined ? patch.firstName.trim() : m.firstName,
            middleName:
              patch.middleName !== undefined ? patch.middleName.trim() || undefined : m.middleName,
            lastName: patch.lastName !== undefined ? patch.lastName.trim() : m.lastName,
            nickname:
              patch.nickname !== undefined ? patch.nickname.trim() || undefined : m.nickname,
            gender: patch.gender ?? m.gender,
            birthDate:
              patch.birthDate !== undefined ? patch.birthDate.trim() || undefined : m.birthDate,
            deathDate:
              patch.deathDate !== undefined ? patch.deathDate.trim() || undefined : m.deathDate,
            photoUri:
              patch.photoUri !== undefined ? patch.photoUri.trim() || undefined : m.photoUri,
            avatarColor: patch.avatarColor ?? m.avatarColor,
            phone: patch.phone !== undefined ? patch.phone.trim() || undefined : m.phone,
            email: patch.email !== undefined ? patch.email.trim() || undefined : m.email,
            address: patch.address !== undefined ? patch.address.trim() || undefined : m.address,
            socialLinks: patch.socialLinks ?? m.socialLinks,
            occupation:
              patch.occupation !== undefined ? patch.occupation.trim() || undefined : m.occupation,
            bio: patch.bio !== undefined ? patch.bio.trim() || undefined : m.bio,
            medicalNotes:
              patch.medicalNotes !== undefined
                ? patch.medicalNotes.trim() || undefined
                : m.medicalNotes,
            trivia: patch.trivia !== undefined ? patch.trivia.trim() || undefined : m.trivia,
            updatedAt: now,
          };
        }),
      }));
    },
    [commit]
  );

  const deleteMember = useCallback(
    (memberId: string) => {
      commit((prev) => ({
        ...prev,
        members: removeMemberFromGraph(prev.members, memberId),
      }));
    },
    [commit]
  );

  const linkRelationship = useCallback(
    (
      sourceId: string,
      targetId: string,
      relation: RelationshipType
    ): { ok: boolean; error?: string } => {
      const check = linkMemberRelationship(db.members, sourceId, targetId, relation);
      if (check.error) {
        return { ok: false, error: check.error };
      }
      commit((prev) => {
        const res = linkMemberRelationship(prev.members, sourceId, targetId, relation);
        return res.error ? prev : { ...prev, members: res.members };
      });
      return { ok: true };
    },
    [commit, db.members]
  );

  const unlinkRelationship = useCallback(
    (sourceId: string, targetId: string, relation: RelationshipType) => {
      commit((prev) => ({
        ...prev,
        members: unlinkMemberRelationship(prev.members, sourceId, targetId, relation),
      }));
    },
    [commit]
  );

  const updatePartnershipMeta = useCallback(
    (memberAId: string, memberBId: string, meta: PartnershipMeta) => {
      commit((prev) => ({
        ...prev,
        members: updatePartnershipStatusInGraph(prev.members, memberAId, memberBId, meta),
      }));
    },
    [commit]
  );

  const addHighlight = useCallback(
    (memberId: string, input: HighlightInput): Highlight | null => {
      const now = new Date().toISOString();
      const cleanedPhotos = (input.photos ?? []).map((p) => p.trim()).filter(Boolean);
      const cleanedTags = Array.from(
        new Set((input.taggedMemberIds ?? []).filter((id) => id && id !== memberId))
      );
      const highlight: Highlight = {
        id: generateId('hl'),
        title: input.title.trim(),
        date: input.date.trim(),
        category: input.category,
        description: input.description.trim(),
        photos: cleanedPhotos.length > 0 ? cleanedPhotos : undefined,
        taggedMemberIds: cleanedTags.length > 0 ? cleanedTags : undefined,
        createdAt: now,
      };
      commit((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memberId
            ? { ...m, highlights: [highlight, ...m.highlights], updatedAt: now }
            : m
        ),
      }));
      return highlight;
    },
    [commit]
  );

  const updateHighlight = useCallback(
    (memberId: string, highlightId: string, patch: HighlightInput) => {
      const now = new Date().toISOString();
      const cleanedPhotos = (patch.photos ?? []).map((p) => p.trim()).filter(Boolean);
      const cleanedTags = Array.from(
        new Set((patch.taggedMemberIds ?? []).filter((id) => id && id !== memberId))
      );
      commit((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memberId
            ? {
                ...m,
                highlights: m.highlights.map((h) =>
                  h.id === highlightId
                    ? {
                        ...h,
                        title: patch.title.trim(),
                        date: patch.date.trim(),
                        category: patch.category,
                        description: patch.description.trim(),
                        photos: cleanedPhotos.length > 0 ? cleanedPhotos : undefined,
                        taggedMemberIds: cleanedTags.length > 0 ? cleanedTags : undefined,
                      }
                    : h
                ),
                updatedAt: now,
              }
            : m
        ),
      }));
    },
    [commit]
  );

  const deleteHighlight = useCallback(
    (memberId: string, highlightId: string) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memberId
            ? {
                ...m,
                highlights: m.highlights.filter((h) => h.id !== highlightId),
                updatedAt: now,
              }
            : m
        ),
      }));
    },
    [commit]
  );

  return (
    <FamilyContext.Provider
      value={{
        isLoading,
        userName: db.userName,
        hasCompletedOnboarding: Boolean(db.hasCompletedOnboarding && db.userName.trim()),
        families: db.families,
        members: db.members,
        setUserName,
        addFamily,
        updateFamily,
        deleteFamily,
        addMember,
        updateMember,
        deleteMember,
        linkRelationship,
        unlinkRelationship,
        updatePartnershipMeta,
        addHighlight,
        updateHighlight,
        deleteHighlight,
      }}
    >
      {children}
    </FamilyContext.Provider>
  );
}

export function useFamilyStore(): FamilyContextValue {
  const ctx = useContext(FamilyContext);
  if (!ctx) {
    throw new Error('useFamilyStore must be used inside a FamilyProvider');
  }
  return ctx;
}
