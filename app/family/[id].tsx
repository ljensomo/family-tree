import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { FamilyTreeCanvas } from '@/components/FamilyTreeCanvas';
import { HighlightPostCard } from '@/components/HighlightPostCard';
import { MemberFormModal } from '@/components/MemberFormModal';
import { MemberProfileModal } from '@/components/MemberProfileModal';
import { RelationshipManagerModal } from '@/components/RelationshipManagerModal';
import { useFamilyStore } from '@/store/FamilyContext';
import { Member, RelationshipType } from '@/types/family';
import {
  formatDateDisplay,
  getFullName,
  getMemberRelations,
} from '@/utils/treeHelpers';

type FamilyTab = 'tree' | 'members' | 'highlights';
type MemberFilter = 'all' | 'living' | 'memorial';

export default function FamilyWorkspaceScreen() {
  const router = useRouter();
  const { id, tab, memberId } = useLocalSearchParams<{
    id: string;
    tab?: string;
    memberId?: string;
  }>();

  const { families, members } = useFamilyStore();
  const family = useMemo(() => families.find((f) => f.id === id) ?? null, [families, id]);
  const familyMembers = useMemo(
    () => members.filter((m) => m.familyId === id),
    [id, members]
  );

  const [activeTab, setActiveTab] = useState<FamilyTab>(
    tab === 'members' ? 'members' : tab === 'highlights' ? 'highlights' : 'tree'
  );
  const [selectedTreeMemberId, setSelectedTreeMemberId] = useState<string | null>(null);
  const [profileMemberId, setProfileMemberId] = useState<string | null>(null);

  const [memberFormVisible, setMemberFormVisible] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [presetLink, setPresetLink] = useState<{
    relatedMemberId: string;
    relation: RelationshipType;
  } | null>(null);

  const [relModalMemberId, setRelModalMemberId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [memberFilter, setMemberFilter] = useState<MemberFilter>('all');

  useEffect(() => {
    if (tab === 'members' || tab === 'highlights' || tab === 'tree') {
      setActiveTab(tab);
    }
  }, [tab]);

  useEffect(() => {
    if (memberId && familyMembers.some((m) => m.id === memberId)) {
      setSelectedTreeMemberId(memberId);
      setProfileMemberId(memberId);
    }
  }, [familyMembers, memberId]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return familyMembers
      .filter((m) => {
        if (memberFilter === 'living' && m.deathDate) return false;
        if (memberFilter === 'memorial' && !m.deathDate) return false;
        if (!q) return true;
        return (
          getFullName(m).toLowerCase().includes(q) ||
          (m.nickname?.toLowerCase().includes(q) ?? false) ||
          (m.occupation?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => a.firstName.localeCompare(b.firstName));
  }, [familyMembers, memberFilter, searchQuery]);

  const familyHighlights = useMemo(() => {
    const entries = familyMembers.flatMap((m) =>
      m.highlights.map((h) => ({
        highlight: h,
        member: m,
      }))
    );
    return entries.sort((a, b) => b.highlight.date.localeCompare(a.highlight.date));
  }, [familyMembers]);

  if (!family) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={styles.notFoundScreen}>
          <Ionicons name="alert-circle-outline" size={42} color="#64748B" />
          <Text style={styles.notFoundTitle}>Family not found</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.replace('/')}>
            <Text style={styles.primaryBtnText}>Back to Dashboard</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </>
    );
  }

  const openAddMember = (link?: { relatedMemberId: string; relation: RelationshipType }) => {
    setEditingMember(null);
    setPresetLink(link ?? null);
    setMemberFormVisible(true);
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <View style={styles.headerTopRow}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.iconBtn}
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={20} color="#0F172A" />
            </TouchableOpacity>

            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() =>
                  router.push({
                    pathname: '/register-family',
                    params: { familyId: family.id },
                  })
                }
                accessibilityLabel="Edit family details"
              >
                <Ionicons name="create-outline" size={18} color="#475569" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.addMemberBtn} onPress={() => openAddMember()}>
                <Ionicons name="person-add-outline" size={16} color="#FFFFFF" />
                <Text style={styles.addMemberText}>Add Member</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.titleBlock}>
            <Text style={styles.familyTitle}>{family.name}</Text>
            {family.description ? (
              <Text style={styles.familyDesc} numberOfLines={2}>
                {family.description}
              </Text>
            ) : null}
          </View>

          {/* Segmented Tabs */}
          <View style={styles.tabBar}>
            {(
              [
                { key: 'tree', label: 'Tree', icon: 'git-network-outline' },
                {
                  key: 'members',
                  label: `Members (${familyMembers.length})`,
                  icon: 'people-outline',
                },
                {
                  key: 'highlights',
                  label: `Highlights (${familyHighlights.length})`,
                  icon: 'sparkles-outline',
                },
              ] as const
            ).map((item) => {
              const active = activeTab === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.tabPill, active && styles.tabPillActive]}
                  onPress={() => setActiveTab(item.key)}
                >
                  <Ionicons
                    name={item.icon}
                    size={15}
                    color={active ? '#0F766E' : '#64748B'}
                  />
                  <Text style={[styles.tabPillText, active && styles.tabPillTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Body */}
        {familyMembers.length === 0 ? (
          <View style={styles.emptyWrap}>
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Ionicons name="people-circle-outline" size={44} color="#0F766E" />
              </View>
              <Text style={styles.emptyTitle}>No Family Members Yet</Text>
              <Text style={styles.emptyBody}>
                Add the first member of {family.name} to start building your interactive family
                tree, profiles, and milestone timeline.
              </Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => openAddMember()}>
                <Ionicons name="person-add-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Add First Member</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : activeTab === 'tree' ? (
          <View style={styles.treeWorkspace}>
            <FamilyTreeCanvas
              members={familyMembers}
              selectedMemberId={selectedTreeMemberId}
              onSelectMember={setSelectedTreeMemberId}
              onOpenProfile={(idToOpen) => setProfileMemberId(idToOpen)}
              onQuickAddRelative={(idToLink) => setRelModalMemberId(idToLink)}
            />
          </View>
        ) : activeTab === 'members' ? (
          <ScrollView contentContainerStyle={styles.listContent}>
            <View style={styles.filterRow}>
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={17} color="#64748B" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search by name, nickname, or role..."
                  placeholderTextColor="#94A3B8"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery ? (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={17} color="#94A3B8" />
                  </TouchableOpacity>
                ) : null}
              </View>

              <View style={styles.filterChips}>
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'living', label: 'Living' },
                    { key: 'memorial', label: 'Memorial' },
                  ] as const
                ).map((f) => {
                  const active = memberFilter === f.key;
                  return (
                    <TouchableOpacity
                      key={f.key}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                      onPress={() => setMemberFilter(f.key)}
                    >
                      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                        {f.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {filteredMembers.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No matching members</Text>
                <Text style={styles.emptyBody}>Adjust your search or filter criteria.</Text>
              </View>
            ) : (
              filteredMembers.map((m) => {
                const rel = getMemberRelations(m.id, familyMembers);
                const relSummary = [
                  rel.parents.length ? `${rel.parents.length}P` : null,
                  rel.spouses.length ? `${rel.spouses.length} Partner` : null,
                  rel.children.length ? `${rel.children.length} Child` : null,
                  rel.siblings.length ? `${rel.siblings.length} Sib` : null,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <TouchableOpacity
                    key={m.id}
                    style={styles.memberCard}
                    onPress={() => setProfileMemberId(m.id)}
                  >
                    <Avatar member={m} size={50} />
                    <View style={styles.memberCardInfo}>
                      <View style={styles.memberCardTop}>
                        <Text style={styles.memberName} numberOfLines={1}>
                          {getFullName(m)}
                        </Text>
                        {m.nickname ? (
                          <Text style={styles.memberNick}>“{m.nickname}”</Text>
                        ) : null}
                      </View>
                      <Text style={styles.memberSub} numberOfLines={1}>
                        {m.occupation || (m.birthDate ? `Born ${formatDateDisplay(m.birthDate)}` : 'Family member')}
                      </Text>
                      <View style={styles.memberBadges}>
                        {relSummary ? (
                          <View style={styles.smallBadge}>
                            <Text style={styles.smallBadgeText}>{relSummary}</Text>
                          </View>
                        ) : null}
                        {m.highlights.length > 0 ? (
                          <View style={[styles.smallBadge, { backgroundColor: '#FEF3C7' }]}>
                            <Ionicons name="sparkles" size={11} color="#D97706" />
                            <Text style={[styles.smallBadgeText, { color: '#B45309' }]}>
                              {m.highlights.length}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.traceIconBtn}
                      onPress={() => {
                        setSelectedTreeMemberId(m.id);
                        setActiveTab('tree');
                      }}
                      accessibilityLabel={`Locate ${m.firstName} in tree`}
                    >
                      <Ionicons name="git-network-outline" size={17} color="#0F766E" />
                    </TouchableOpacity>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={styles.listContent}>
            {familyHighlights.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="sparkles-outline" size={32} color="#94A3B8" />
                <Text style={styles.emptyTitle}>No Highlights Recorded Yet</Text>
                <Text style={styles.emptyBody}>
                  Open any family member’s profile to commemorate birthdays, anniversaries,
                  graduations, and special memories.
                </Text>
              </View>
            ) : (
              familyHighlights.map(({ highlight, member }) => {
                const tagged = (highlight.taggedMemberIds ?? [])
                  .map((tid) => familyMembers.find((fm) => fm.id === tid))
                  .filter((m): m is Member => Boolean(m));
                return (
                  <HighlightPostCard
                    key={highlight.id}
                    highlight={highlight}
                    member={member}
                    taggedMembers={tagged}
                    onPressAuthor={() => setProfileMemberId(member.id)}
                    onPressTaggedMember={(tid) => setProfileMemberId(tid)}
                  />
                );
              })
            )}
          </ScrollView>
        )}

        {/* Member Profile Modal */}
        <MemberProfileModal
          visible={Boolean(profileMemberId)}
          memberId={profileMemberId}
          onClose={() => setProfileMemberId(null)}
          onSelectMember={(nextId) => {
            setProfileMemberId(nextId);
            setSelectedTreeMemberId(nextId);
          }}
          onEditMember={(memberToEdit) => {
            setEditingMember(memberToEdit);
            setPresetLink(null);
            setMemberFormVisible(true);
          }}
          onManageRelationships={(idToManage) => {
            setRelModalMemberId(idToManage);
          }}
        />

        {/* Add / Edit Member Modal */}
        <MemberFormModal
          visible={memberFormVisible}
          familyId={family.id}
          editingMember={editingMember}
          presetLink={presetLink}
          onClose={() => {
            setMemberFormVisible(false);
            setEditingMember(null);
            setPresetLink(null);
          }}
          onSaved={(saved) => {
            setSelectedTreeMemberId(saved.id);
          }}
        />

        {/* Relationship Manager Modal */}
        <RelationshipManagerModal
          visible={Boolean(relModalMemberId)}
          memberId={relModalMemberId}
          onClose={() => setRelModalMemberId(null)}
          onCreateNewRelative={(relatedId, relation) => {
            openAddMember({ relatedMemberId: relatedId, relation });
          }}
        />
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  notFoundScreen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
    padding: 20,
  },
  notFoundTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 12,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleBlock: {
    gap: 3,
    paddingHorizontal: 2,
  },
  familyTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  familyDesc: {
    fontSize: 13.5,
    color: '#64748B',
    lineHeight: 19,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addMemberBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0F766E',
    paddingHorizontal: 16,
    minHeight: 44,
    borderRadius: 999,
  },
  addMemberText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 42,
    borderRadius: 9,
  },
  tabPillActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  tabPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  tabPillTextActive: {
    color: '#0F766E',
    fontWeight: '700',
  },
  treeWorkspace: {
    flex: 1,
    padding: 12,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 28,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    gap: 10,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#0F766E',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    gap: 12,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
    paddingBottom: 32,
  },
  filterRow: {
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  filterChips: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  filterChipActive: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  memberCardInfo: {
    flex: 1,
    gap: 3,
  },
  memberCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  memberNick: {
    fontSize: 12,
    color: '#0F766E',
    fontStyle: 'italic',
  },
  memberSub: {
    fontSize: 13,
    color: '#64748B',
  },
  memberBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  smallBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  smallBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  traceIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  highlightCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  highlightTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  catText: {
    fontSize: 11,
    fontWeight: '700',
  },
  highlightDate: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  highlightTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  highlightDesc: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
  },
  highlightMemberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  highlightMemberName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
});
