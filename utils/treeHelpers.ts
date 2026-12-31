import {
  Family,
  Member,
  MemberRelations,
  PartnershipMeta,
  PartnershipStatus,
  RelationshipType,
  UpcomingMilestone,
} from '@/types/family';

export function getFullName(member: Pick<Member, 'firstName' | 'middleName' | 'lastName'>): string {
  return [member.firstName, member.middleName, member.lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
}

export function getInitials(member: Pick<Member, 'firstName' | 'lastName'>): string {
  const first = member.firstName?.trim().charAt(0) ?? '';
  const last = member.lastName?.trim().charAt(0) ?? '';
  return `${first}${last}`.toUpperCase() || '?';
}

export function isValidIsoDate(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const [y, m, d] = trimmed.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function formatDateDisplay(iso?: string): string {
  if (!iso || !isValidIsoDate(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTimestampDisplay(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const datePart = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

export function calculateAge(birthDate?: string, deathDate?: string): number | null {
  if (!birthDate || !isValidIsoDate(birthDate)) return null;
  const [by, bm, bd] = birthDate.split('-').map(Number);
  let endYear: number;
  let endMonth: number;
  let endDay: number;

  if (deathDate && isValidIsoDate(deathDate)) {
    [endYear, endMonth, endDay] = deathDate.split('-').map(Number);
  } else {
    const now = new Date();
    endYear = now.getFullYear();
    endMonth = now.getMonth() + 1;
    endDay = now.getDate();
  }

  let age = endYear - by;
  if (endMonth < bm || (endMonth === bm && endDay < bd)) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

function uniqueIds(ids: string[]): string[] {
  return Array.from(new Set(ids.filter(Boolean)));
}

/**
 * Checks whether `candidateAncestorId` is an ancestor of `memberId`.
 * Used to prevent cycles in parent-child relationships.
 */
export function isAncestor(
  candidateAncestorId: string,
  memberId: string,
  memberMap: Map<string, Member>
): boolean {
  if (candidateAncestorId === memberId) return true;
  const visited = new Set<string>();
  const stack = [...(memberMap.get(memberId)?.parentIds ?? [])];

  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (curr === candidateAncestorId) return true;
    if (visited.has(curr)) continue;
    visited.add(curr);
    const parent = memberMap.get(curr);
    if (parent) {
      for (const pid of parent.parentIds) {
        if (!visited.has(pid)) stack.push(pid);
      }
    }
  }
  return false;
}

export function getMemberRelations(memberId: string, familyMembers: Member[]): MemberRelations {
  const byId = new Map(familyMembers.map((m) => [m.id, m]));
  const target = byId.get(memberId);
  if (!target) {
    return { parents: [], spouses: [], children: [], siblings: [] };
  }

  const parents = uniqueIds(target.parentIds)
    .map((id) => byId.get(id))
    .filter((m): m is Member => Boolean(m));

  const spouses = uniqueIds(target.spouseIds)
    .map((id) => byId.get(id))
    .filter((m): m is Member => Boolean(m));

  const children = uniqueIds(target.childIds)
    .map((id) => byId.get(id))
    .filter((m): m is Member => Boolean(m));

  // Derive siblings from shared parents OR explicit sibling links
  const siblingIdSet = new Set<string>(target.siblingIds);
  for (const other of familyMembers) {
    if (other.id === target.id) continue;
    const sharesParent = other.parentIds.some((pid) => target.parentIds.includes(pid));
    if (sharesParent || other.siblingIds.includes(target.id)) {
      siblingIdSet.add(other.id);
    }
  }
  const siblings = Array.from(siblingIdSet)
    .map((id) => byId.get(id))
    .filter((m): m is Member => Boolean(m));

  return { parents, spouses, children, siblings };
}

/**
 * Links `sourceId` -> `targetId` where `relation` describes what `targetId` is to `sourceId`.
 * Example: relation = 'parent' means `targetId` becomes a parent of `sourceId`.
 */
export function linkMemberRelationship(
  members: Member[],
  sourceId: string,
  targetId: string,
  relation: RelationshipType
): { members: Member[]; error?: string } {
  if (sourceId === targetId) {
    return { members, error: 'Cannot link a member to themselves.' };
  }

  const map = new Map(members.map((m) => [m.id, m]));
  const source = map.get(sourceId);
  const target = map.get(targetId);

  if (!source || !target) {
    return { members, error: 'One or both selected members no longer exist.' };
  }
  if (source.familyId !== target.familyId) {
    return { members, error: 'Members must belong to the same family.' };
  }

  if (relation === 'parent') {
    if (isAncestor(sourceId, targetId, map)) {
      return { members, error: 'This link would create a circular parent-child loop.' };
    }
    const now = new Date().toISOString();
    return {
      members: members.map((m) => {
        if (m.id === sourceId) {
          return { ...m, parentIds: uniqueIds([...m.parentIds, targetId]), updatedAt: now };
        }
        if (m.id === targetId) {
          return { ...m, childIds: uniqueIds([...m.childIds, sourceId]), updatedAt: now };
        }
        return m;
      }),
    };
  }

  if (relation === 'child') {
    if (isAncestor(targetId, sourceId, map)) {
      return { members, error: 'This link would create a circular parent-child loop.' };
    }
    const now = new Date().toISOString();
    return {
      members: members.map((m) => {
        if (m.id === sourceId) {
          return { ...m, childIds: uniqueIds([...m.childIds, targetId]), updatedAt: now };
        }
        if (m.id === targetId) {
          return { ...m, parentIds: uniqueIds([...m.parentIds, sourceId]), updatedAt: now };
        }
        return m;
      }),
    };
  }

  if (relation === 'spouse') {
    if (isAncestor(sourceId, targetId, map) || isAncestor(targetId, sourceId, map)) {
      return { members, error: 'Cannot link an ancestor and descendant as partners.' };
    }
    const now = new Date().toISOString();
    return {
      members: members.map((m) => {
        if (m.id === sourceId) {
          const nextMeta = { ...(m.spouseMeta ?? {}) };
          if (!nextMeta[targetId]) {
            nextMeta[targetId] = { status: 'current' };
          }
          return {
            ...m,
            spouseIds: uniqueIds([...m.spouseIds, targetId]),
            spouseMeta: nextMeta,
            updatedAt: now,
          };
        }
        if (m.id === targetId) {
          const nextMeta = { ...(m.spouseMeta ?? {}) };
          if (!nextMeta[sourceId]) {
            nextMeta[sourceId] = { status: 'current' };
          }
          return {
            ...m,
            spouseIds: uniqueIds([...m.spouseIds, sourceId]),
            spouseMeta: nextMeta,
            updatedAt: now,
          };
        }
        return m;
      }),
    };
  }

  // sibling
  if (isAncestor(sourceId, targetId, map) || isAncestor(targetId, sourceId, map)) {
    return { members, error: 'Cannot link an ancestor and descendant as siblings.' };
  }
  const now = new Date().toISOString();
  return {
    members: members.map((m) => {
      if (m.id === sourceId) {
        return { ...m, siblingIds: uniqueIds([...m.siblingIds, targetId]), updatedAt: now };
      }
      if (m.id === targetId) {
        return { ...m, siblingIds: uniqueIds([...m.siblingIds, sourceId]), updatedAt: now };
      }
      return m;
    }),
  };
}

export function unlinkMemberRelationship(
  members: Member[],
  sourceId: string,
  targetId: string,
  relation: RelationshipType
): Member[] {
  const now = new Date().toISOString();
  return members.map((m) => {
    if (relation === 'parent') {
      if (m.id === sourceId) {
        return { ...m, parentIds: m.parentIds.filter((id) => id !== targetId), updatedAt: now };
      }
      if (m.id === targetId) {
        return { ...m, childIds: m.childIds.filter((id) => id !== sourceId), updatedAt: now };
      }
    } else if (relation === 'child') {
      if (m.id === sourceId) {
        return { ...m, childIds: m.childIds.filter((id) => id !== targetId), updatedAt: now };
      }
      if (m.id === targetId) {
        return { ...m, parentIds: m.parentIds.filter((id) => id !== sourceId), updatedAt: now };
      }
    } else if (relation === 'spouse') {
      if (m.id === sourceId || m.id === targetId) {
        const other = m.id === sourceId ? targetId : sourceId;
        const nextMeta = { ...(m.spouseMeta ?? {}) };
        delete nextMeta[other];
        return {
          ...m,
          spouseIds: m.spouseIds.filter((id) => id !== other),
          spouseMeta: nextMeta,
          updatedAt: now,
        };
      }
    } else if (relation === 'sibling') {
      if (m.id === sourceId || m.id === targetId) {
        const other = m.id === sourceId ? targetId : sourceId;
        return { ...m, siblingIds: m.siblingIds.filter((id) => id !== other), updatedAt: now };
      }
    }
    return m;
  });
}

export function removeMemberFromGraph(members: Member[], memberId: string): Member[] {
  const now = new Date().toISOString();
  return members
    .filter((m) => m.id !== memberId)
    .map((m) => {
      const hadRelationRef =
        m.parentIds.includes(memberId) ||
        m.childIds.includes(memberId) ||
        m.spouseIds.includes(memberId) ||
        m.siblingIds.includes(memberId);
      const hadTagRef = m.highlights.some((h) => h.taggedMemberIds?.includes(memberId));
      if (!hadRelationRef && !hadTagRef) return m;
      const nextMeta = { ...(m.spouseMeta ?? {}) };
      delete nextMeta[memberId];
      return {
        ...m,
        parentIds: m.parentIds.filter((id) => id !== memberId),
        childIds: m.childIds.filter((id) => id !== memberId),
        spouseIds: m.spouseIds.filter((id) => id !== memberId),
        spouseMeta: nextMeta,
        siblingIds: m.siblingIds.filter((id) => id !== memberId),
        highlights: hadTagRef
          ? m.highlights.map((h) =>
              h.taggedMemberIds?.includes(memberId)
                ? {
                    ...h,
                    taggedMemberIds: h.taggedMemberIds.filter((id) => id !== memberId),
                  }
                : h
            )
          : m.highlights,
        updatedAt: now,
      };
    });
}

export function getPartnershipStatus(
  member: Member,
  partnerId: string
): PartnershipStatus {
  return member.spouseMeta?.[partnerId]?.status ?? 'current';
}

export function getPartnershipLabel(status: PartnershipStatus): string {
  switch (status) {
    case 'current':
      return 'Current';
    case 'former':
      return 'Former';
    case 'widowed':
      return 'Widowed';
    case 'partner':
      return 'Partner';
  }
}

export function updatePartnershipStatusInGraph(
  members: Member[],
  memberAId: string,
  memberBId: string,
  meta: PartnershipMeta
): Member[] {
  const now = new Date().toISOString();
  return members.map((m) => {
    if (m.id === memberAId) {
      return {
        ...m,
        spouseMeta: { ...(m.spouseMeta ?? {}), [memberBId]: meta },
        updatedAt: now,
      };
    }
    if (m.id === memberBId) {
      return {
        ...m,
        spouseMeta: { ...(m.spouseMeta ?? {}), [memberAId]: meta },
        updatedAt: now,
      };
    }
    return m;
  });
}

function getNextAnnualOccurrence(isoDate: string, today: Date): { nextDate: Date; daysUntil: number; yearsCount: number } | null {
  if (!isValidIsoDate(isoDate)) return null;
  const [origY, origM, origD] = isoDate.split('-').map(Number);

  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let candidateYear = todayMidnight.getFullYear();

  const buildSafeDate = (year: number) => {
    // Handle Feb 29 cleanly on non-leap years
    const daysInMonth = new Date(year, origM, 0).getDate();
    return new Date(year, origM - 1, Math.min(origD, daysInMonth));
  };

  let candidate = buildSafeDate(candidateYear);
  if (candidate.getTime() < todayMidnight.getTime()) {
    candidateYear += 1;
    candidate = buildSafeDate(candidateYear);
  }

  const diffMs = candidate.getTime() - todayMidnight.getTime();
  const daysUntil = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return {
    nextDate: candidate,
    daysUntil,
    yearsCount: Math.max(0, candidateYear - origY),
  };
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getUpcomingMilestones(
  families: Family[],
  members: Member[],
  daysAhead = 60,
  referenceDate = new Date()
): UpcomingMilestone[] {
  const familyMap = new Map(families.map((f) => [f.id, f]));
  const results: UpcomingMilestone[] = [];

  for (const member of members) {
    const familyName = familyMap.get(member.familyId)?.name ?? 'Family';
    const memberName = getFullName(member);

    if (member.birthDate && !member.deathDate) {
      const occ = getNextAnnualOccurrence(member.birthDate, referenceDate);
      if (occ && occ.daysUntil <= daysAhead) {
        results.push({
          id: `up_bday_${member.id}`,
          familyId: member.familyId,
          familyName,
          memberId: member.id,
          memberName,
          title: `${member.firstName}'s Birthday`,
          date: member.birthDate,
          nextOccurrence: toIsoDate(occ.nextDate),
          daysUntil: occ.daysUntil,
          category: 'birthday',
          yearsCount: occ.yearsCount > 0 ? occ.yearsCount : undefined,
          description: occ.yearsCount > 0 ? `Turning ${occ.yearsCount}` : undefined,
        });
      }
    }

    if (member.deathDate) {
      const occ = getNextAnnualOccurrence(member.deathDate, referenceDate);
      if (occ && occ.daysUntil <= daysAhead) {
        results.push({
          id: `up_mem_${member.id}`,
          familyId: member.familyId,
          familyName,
          memberId: member.id,
          memberName,
          title: `${member.firstName}'s Memorial`,
          date: member.deathDate,
          nextOccurrence: toIsoDate(occ.nextDate),
          daysUntil: occ.daysUntil,
          category: 'memorial',
          yearsCount: occ.yearsCount > 0 ? occ.yearsCount : undefined,
          description: occ.yearsCount > 0 ? `${occ.yearsCount} year remembrance` : undefined,
        });
      }
    }

    for (const h of member.highlights) {
      if (h.category === 'anniversary' || h.category === 'birthday' || h.category === 'memorial') {
        const occ = getNextAnnualOccurrence(h.date, referenceDate);
        if (occ && occ.daysUntil <= daysAhead) {
          results.push({
            id: `up_hl_${h.id}`,
            familyId: member.familyId,
            familyName,
            memberId: member.id,
            memberName,
            title: h.title,
            date: h.date,
            nextOccurrence: toIsoDate(occ.nextDate),
            daysUntil: occ.daysUntil,
            category: h.category,
            yearsCount: occ.yearsCount > 0 ? occ.yearsCount : undefined,
            description: h.description,
          });
        }
      }
    }
  }

  return results.sort((a, b) => a.daysUntil - b.daysUntil || a.memberName.localeCompare(b.memberName));
}
