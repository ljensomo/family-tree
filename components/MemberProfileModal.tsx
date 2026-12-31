import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { HighlightFormModal } from '@/components/HighlightFormModal';
import { HighlightPostCard } from '@/components/HighlightPostCard';
import { useFamilyStore } from '@/store/FamilyContext';
import { Highlight, Member } from '@/types/family';
import { copyTextValue, openExternalUrl } from '@/utils/storage';
import {
  calculateAge,
  formatDateDisplay,
  getFullName,
  getMemberRelations,
  getPartnershipLabel,
  getPartnershipStatus,
} from '@/utils/treeHelpers';

interface MemberProfileModalProps {
  visible: boolean;
  memberId: string | null;
  onClose: () => void;
  onSelectMember: (memberId: string) => void;
  onEditMember: (member: Member) => void;
  onManageRelationships: (memberId: string) => void;
}

function confirmAction(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.confirm === 'function') {
    if (window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onConfirm },
  ]);
}

export function MemberProfileModal({
  visible,
  memberId,
  onClose,
  onSelectMember,
  onEditMember,
  onManageRelationships,
}: MemberProfileModalProps) {
  const { members, deleteMember, deleteHighlight } = useFamilyStore();
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);
  const [sortNewestFirst, setSortNewestFirst] = useState(true);
  const [highlightModalVisible, setHighlightModalVisible] = useState(false);
  const [editingHighlight, setEditingHighlight] = useState<Highlight | null>(null);

  const member = useMemo(
    () => members.find((m) => m.id === memberId) ?? null,
    [memberId, members]
  );

  const familyMembers = useMemo(
    () => (member ? members.filter((m) => m.familyId === member.familyId) : []),
    [member, members]
  );

  const relations = useMemo(
    () => (member ? getMemberRelations(member.id, familyMembers) : null),
    [familyMembers, member]
  );

  const familyMemberMap = useMemo(
    () => new Map(familyMembers.map((m) => [m.id, m])),
    [familyMembers]
  );

  const profileHighlights = useMemo(() => {
    if (!member) return [];
    const ownEntries = member.highlights.map((h) => ({
      highlight: h,
      author: member,
      isOwned: true,
    }));
    const taggedEntries = familyMembers.flatMap((fm) =>
      fm.id === member.id
        ? []
        : fm.highlights
            .filter((h) => h.taggedMemberIds?.includes(member.id))
            .map((h) => ({
              highlight: h,
              author: fm,
              isOwned: false,
            }))
    );
    return [...ownEntries, ...taggedEntries].sort((a, b) =>
      sortNewestFirst
        ? b.highlight.date.localeCompare(a.highlight.date)
        : a.highlight.date.localeCompare(b.highlight.date)
    );
  }, [familyMembers, member, sortNewestFirst]);

  const partnerGroups = useMemo(() => {
    if (!member || !relations) return { groups: [], otherChildren: [] as Member[] };
    const matchedChildIds = new Set<string>();
    const groups = relations.spouses.map((partner) => {
      const sharedChildren = relations.children.filter((c) => c.parentIds.includes(partner.id));
      sharedChildren.forEach((c) => matchedChildIds.add(c.id));
      return {
        partner,
        status: getPartnershipStatus(member, partner.id),
        sharedChildren,
      };
    });
    const otherChildren = relations.children.filter((c) => !matchedChildIds.has(c.id));
    return { groups, otherChildren };
  }, [member, relations]);

  if (!member || !relations) {
    return null;
  }

  const age = calculateAge(member.birthDate, member.deathDate);
  const birthFormatted = formatDateDisplay(member.birthDate);
  const deathFormatted = formatDateDisplay(member.deathDate);

  const handleCopy = async (label: string, value: string) => {
    const ok = await copyTextValue(label, value);
    if (ok) {
      setCopiedLabel(`${label} copied`);
      setTimeout(() => setCopiedLabel(null), 2000);
    }
  };

  const handleDeleteMember = () => {
    confirmAction(
      'Delete Member',
      `Remove ${getFullName(member)} from this family tree? All relationship links will also be updated.`,
      () => {
        deleteMember(member.id);
        onClose();
      }
    );
  };

  const handleDeleteHighlight = (h: Highlight) => {
    confirmAction('Delete Highlight', `Remove "${h.title}" from ${member.firstName}'s timeline?`, () => {
      deleteHighlight(member.id, h.id);
    });
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView
        edges={Platform.OS === 'ios' ? ['bottom', 'left', 'right'] : ['top', 'bottom', 'left', 'right']}
        style={styles.root}
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={onClose}
            style={styles.topIconBtn}
            accessibilityLabel="Close profile"
          >
            <Ionicons name="close" size={22} color="#334155" />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Member Profile</Text>
          <View style={styles.topActions}>
            <TouchableOpacity onPress={() => onEditMember(member)} style={styles.editBtn}>
              <Ionicons name="create-outline" size={16} color="#0F766E" />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDeleteMember}
              style={styles.deleteIconBtn}
              accessibilityLabel="Delete member"
            >
              <Ionicons name="trash-outline" size={18} color="#DC2626" />
            </TouchableOpacity>
          </View>
        </View>

        {copiedLabel ? (
          <View style={styles.toast}>
            <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
            <Text style={styles.toastText}>{copiedLabel}</Text>
          </View>
        ) : null}

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Hero Card */}
          <View style={styles.heroCard}>
            <Avatar member={member} size={76} />
            <View style={styles.heroInfo}>
              <Text style={styles.heroName}>{getFullName(member)}</Text>
              <View style={styles.badgeRow}>
                {member.nickname ? (
                  <View style={styles.nickBadge}>
                    <Text style={styles.nickBadgeText}>“{member.nickname}”</Text>
                  </View>
                ) : null}
                <View style={styles.genderBadge}>
                  <Text style={styles.genderBadgeText}>
                    {member.gender.charAt(0).toUpperCase() + member.gender.slice(1)}
                  </Text>
                </View>
                {age !== null ? (
                  <View style={styles.ageBadge}>
                    <Text style={styles.ageBadgeText}>
                      {member.deathDate ? `Lived ${age} yrs` : `Age ${age}`}
                    </Text>
                  </View>
                ) : null}
              </View>
              {member.occupation ? (
                <Text style={styles.occupationText}>{member.occupation}</Text>
              ) : null}
            </View>
          </View>

          {/* Quick Actions Bar */}
          <View style={styles.quickBar}>
            <TouchableOpacity
              style={styles.quickBarBtn}
              onPress={() => onEditMember(member)}
            >
              <Ionicons name="person-outline" size={16} color="#0F766E" />
              <Text style={styles.quickBarText}>Edit Info</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickBarBtn}
              onPress={() => onManageRelationships(member.id)}
            >
              <Ionicons name="git-branch-outline" size={16} color="#0F766E" />
              <Text style={styles.quickBarText}>Link Relatives</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickBarPrimary}
              onPress={() => {
                setEditingHighlight(null);
                setHighlightModalVisible(true);
              }}
            >
              <Ionicons name="sparkles-outline" size={16} color="#FFFFFF" />
              <Text style={styles.quickBarPrimaryText}>Add Highlight</Text>
            </TouchableOpacity>
          </View>

          {/* Basic Info */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="person-outline" size={18} color="#0F766E" />
              <Text style={styles.sectionTitle}>Basic Info</Text>
            </View>
            <View style={styles.infoGrid}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Birth Date</Text>
                <Text style={styles.infoValue}>{birthFormatted || 'Not recorded'}</Text>
              </View>
              {member.deathDate ? (
                <View style={styles.infoItem}>
                  <Text style={styles.infoLabel}>Death Date</Text>
                  <Text style={styles.infoValue}>{deathFormatted}</Text>
                </View>
              ) : null}
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Full Name</Text>
                <Text style={styles.infoValue}>{getFullName(member)}</Text>
              </View>
            </View>
          </View>

          {/* Family Relationships & Partnerships */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderBetween}>
              <View style={styles.sectionHeader}>
                <Ionicons name="git-branch-outline" size={18} color="#0F766E" />
                <Text style={styles.sectionTitle}>Relationships</Text>
              </View>
              <TouchableOpacity
                style={styles.smallActionBtn}
                onPress={() => onManageRelationships(member.id)}
              >
                <Ionicons name="link-outline" size={14} color="#0F766E" />
                <Text style={styles.smallActionText}>Manage</Text>
              </TouchableOpacity>
            </View>

            {relations.parents.length === 0 &&
            relations.spouses.length === 0 &&
            relations.children.length === 0 &&
            relations.siblings.length === 0 ? (
              <Text style={styles.mutedText}>
                No relationships linked yet. Tap Manage to connect parents, partners, children, or
                siblings.
              </Text>
            ) : (
              <View style={styles.relContainer}>
                {relations.parents.length > 0 ? (
                  <View style={styles.relGroup}>
                    <Text style={styles.relGroupLabel}>Parents</Text>
                    <View style={styles.relChipsWrap}>
                      {relations.parents.map((rel) => (
                        <TouchableOpacity
                          key={rel.id}
                          style={styles.relChip}
                          onPress={() => onSelectMember(rel.id)}
                        >
                          <Avatar member={rel} size={24} />
                          <Text style={styles.relChipText}>{getFullName(rel)}</Text>
                          <Ionicons name="chevron-forward" size={14} color="#64748B" />
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                ) : null}

                {partnerGroups.groups.length > 0 ? (
                  <View style={styles.relGroup}>
                    <Text style={styles.relGroupLabel}>
                      {partnerGroups.groups.length > 1
                        ? `Partnerships (${partnerGroups.groups.length})`
                        : 'Partner & Children'}
                    </Text>
                    <View style={styles.partnershipStack}>
                      {partnerGroups.groups.map(({ partner, status, sharedChildren }) => {
                        const isFormer = status === 'former' || status === 'widowed';
                        return (
                          <View key={partner.id} style={styles.partnershipCard}>
                            <TouchableOpacity
                              style={styles.partnershipHeader}
                              onPress={() => onSelectMember(partner.id)}
                            >
                              <Avatar member={partner} size={32} />
                              <View style={{ flex: 1 }}>
                                <Text style={styles.partnerName}>{getFullName(partner)}</Text>
                                <Text style={styles.partnerSub}>
                                  {sharedChildren.length}{' '}
                                  {sharedChildren.length === 1 ? 'child' : 'children'} together
                                </Text>
                              </View>
                              <View
                                style={[
                                  styles.partnerStatusPill,
                                  isFormer && styles.partnerStatusFormer,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.partnerStatusText,
                                    isFormer && styles.partnerStatusFormerText,
                                  ]}
                                >
                                  {getPartnershipLabel(status)}
                                </Text>
                              </View>
                              <Ionicons name="chevron-forward" size={15} color="#64748B" />
                            </TouchableOpacity>

                            {sharedChildren.length > 0 ? (
                              <View style={styles.partnerChildrenRow}>
                                {sharedChildren.map((child) => (
                                  <TouchableOpacity
                                    key={child.id}
                                    style={styles.relChip}
                                    onPress={() => onSelectMember(child.id)}
                                  >
                                    <Avatar member={child} size={22} />
                                    <Text style={styles.relChipText}>{getFullName(child)}</Text>
                                  </TouchableOpacity>
                                ))}
                              </View>
                            ) : null}
                          </View>
                        );
                      })}
                    </View>
                  </View>
                ) : null}

                {partnerGroups.otherChildren.length > 0 ? (
                  <View style={styles.relGroup}>
                    <Text style={styles.relGroupLabel}>
                      {partnerGroups.groups.length > 0 ? 'Other Children' : 'Children'}
                    </Text>
                    <View style={styles.relChipsWrap}>
                      {partnerGroups.otherChildren.map((rel) => (
                        <TouchableOpacity
                          key={rel.id}
                          style={styles.relChip}
                          onPress={() => onSelectMember(rel.id)}
                        >
                          <Avatar member={rel} size={24} />
                          <Text style={styles.relChipText}>{getFullName(rel)}</Text>
                          <Ionicons name="chevron-forward" size={14} color="#64748B" />
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                ) : null}

                {relations.siblings.length > 0 ? (
                  <View style={styles.relGroup}>
                    <Text style={styles.relGroupLabel}>Siblings</Text>
                    <View style={styles.relChipsWrap}>
                      {relations.siblings.map((rel) => (
                        <TouchableOpacity
                          key={rel.id}
                          style={styles.relChip}
                          onPress={() => onSelectMember(rel.id)}
                        >
                          <Avatar member={rel} size={24} />
                          <Text style={styles.relChipText}>{getFullName(rel)}</Text>
                          <Ionicons name="chevron-forward" size={14} color="#64748B" />
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                ) : null}
              </View>
            )}
          </View>

          {/* Contact Info */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="call-outline" size={18} color="#0F766E" />
              <Text style={styles.sectionTitle}>Contact Information</Text>
            </View>

            {!member.phone &&
            !member.email &&
            !member.address &&
            member.socialLinks.length === 0 ? (
              <Text style={styles.mutedText}>No contact details added yet.</Text>
            ) : (
              <View style={styles.contactList}>
                {member.phone ? (
                  <View style={styles.contactRow}>
                    <View style={styles.contactMain}>
                      <Text style={styles.infoLabel}>Phone</Text>
                      <Text style={styles.infoValue}>{member.phone}</Text>
                    </View>
                    <View style={styles.contactBtns}>
                      <TouchableOpacity
                        style={styles.quickActionPill}
                        onPress={() => openExternalUrl(`tel:${member.phone}`)}
                      >
                        <Ionicons name="call" size={14} color="#0F766E" />
                        <Text style={styles.quickActionText}>Call</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.quickIconBtn}
                        onPress={() => handleCopy('Phone', member.phone!)}
                      >
                        <Ionicons name="copy-outline" size={16} color="#475569" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}

                {member.email ? (
                  <View style={styles.contactRow}>
                    <View style={styles.contactMain}>
                      <Text style={styles.infoLabel}>Email</Text>
                      <Text style={styles.infoValue}>{member.email}</Text>
                    </View>
                    <View style={styles.contactBtns}>
                      <TouchableOpacity
                        style={styles.quickActionPill}
                        onPress={() => openExternalUrl(`mailto:${member.email}`)}
                      >
                        <Ionicons name="mail" size={14} color="#0F766E" />
                        <Text style={styles.quickActionText}>Email</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.quickIconBtn}
                        onPress={() => handleCopy('Email', member.email!)}
                      >
                        <Ionicons name="copy-outline" size={16} color="#475569" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}

                {member.address ? (
                  <View style={styles.contactRow}>
                    <View style={styles.contactMain}>
                      <Text style={styles.infoLabel}>Address / Location</Text>
                      <Text style={styles.infoValue}>{member.address}</Text>
                    </View>
                    <View style={styles.contactBtns}>
                      <TouchableOpacity
                        style={styles.quickActionPill}
                        onPress={() =>
                          openExternalUrl(
                            `https://maps.google.com/?q=${encodeURIComponent(member.address!)}`
                          )
                        }
                      >
                        <Ionicons name="location" size={14} color="#0F766E" />
                        <Text style={styles.quickActionText}>Map</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.quickIconBtn}
                        onPress={() => handleCopy('Address', member.address!)}
                      >
                        <Ionicons name="copy-outline" size={16} color="#475569" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}

                {member.socialLinks.map((soc) => {
                  const isUrl = /^https?:\/\//i.test(soc.urlOrHandle);
                  return (
                    <View key={soc.id} style={styles.contactRow}>
                      <View style={styles.contactMain}>
                        <Text style={styles.infoLabel}>{soc.platform}</Text>
                        <Text style={styles.infoValue}>{soc.urlOrHandle}</Text>
                      </View>
                      <View style={styles.contactBtns}>
                        {isUrl ? (
                          <TouchableOpacity
                            style={styles.quickActionPill}
                            onPress={() => openExternalUrl(soc.urlOrHandle)}
                          >
                            <Ionicons name="open-outline" size={14} color="#0F766E" />
                            <Text style={styles.quickActionText}>Open</Text>
                          </TouchableOpacity>
                        ) : null}
                        <TouchableOpacity
                          style={styles.quickIconBtn}
                          onPress={() => handleCopy(soc.platform, soc.urlOrHandle)}
                        >
                          <Ionicons name="copy-outline" size={16} color="#475569" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Additional Notes */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="document-text-outline" size={18} color="#0F766E" />
              <Text style={styles.sectionTitle}>Additional Notes</Text>
            </View>
            {!member.bio && !member.medicalNotes && !member.trivia && !member.occupation ? (
              <Text style={styles.mutedText}>No notes recorded yet.</Text>
            ) : (
              <View style={styles.notesStack}>
                {member.bio ? (
                  <View style={styles.noteBlock}>
                    <Text style={styles.infoLabel}>Bio</Text>
                    <Text style={styles.noteBody}>{member.bio}</Text>
                  </View>
                ) : null}
                {member.medicalNotes ? (
                  <View style={styles.medicalBox}>
                    <View style={styles.medicalHeader}>
                      <Ionicons name="medkit-outline" size={15} color="#B45309" />
                      <Text style={styles.medicalTitle}>Medical / Allergy Notes</Text>
                    </View>
                    <Text style={styles.medicalBody}>{member.medicalNotes}</Text>
                  </View>
                ) : null}
                {member.trivia ? (
                  <View style={styles.noteBlock}>
                    <Text style={styles.infoLabel}>Family Trivia</Text>
                    <Text style={styles.noteBody}>{member.trivia}</Text>
                  </View>
                ) : null}
              </View>
            )}
          </View>

          {/* Highlights & Commemorations Timeline */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderBetween}>
              <View style={styles.sectionHeader}>
                <Ionicons name="sparkles-outline" size={18} color="#0F766E" />
                <Text style={styles.sectionTitle}>Highlights & Commemorations</Text>
              </View>
              <View style={styles.timelineControls}>
                {profileHighlights.length > 1 ? (
                  <TouchableOpacity
                    style={styles.sortBtn}
                    onPress={() => setSortNewestFirst((v) => !v)}
                  >
                    <Ionicons name="swap-vertical" size={13} color="#475569" />
                    <Text style={styles.sortBtnText}>
                      {sortNewestFirst ? 'Newest' : 'Oldest'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  style={styles.smallPrimaryBtn}
                  onPress={() => {
                    setEditingHighlight(null);
                    setHighlightModalVisible(true);
                  }}
                >
                  <Ionicons name="add" size={15} color="#FFFFFF" />
                  <Text style={styles.smallPrimaryText}>Add</Text>
                </TouchableOpacity>
              </View>
            </View>

            {profileHighlights.length === 0 ? (
              <View style={styles.emptyTimeline}>
                <Ionicons name="calendar-outline" size={24} color="#94A3B8" />
                <Text style={styles.mutedText}>
                  No highlights yet. Add birthdays, anniversaries, graduations, or cherished
                  memories.
                </Text>
              </View>
            ) : (
              <View style={styles.timelineList}>
                {profileHighlights.map(({ highlight: h, author, isOwned }) => {
                  const tagged = (h.taggedMemberIds ?? [])
                    .map((id) => familyMemberMap.get(id))
                    .filter((m): m is Member => Boolean(m));
                  return (
                    <HighlightPostCard
                      key={`${author.id}_${h.id}`}
                      highlight={h}
                      member={author}
                      taggedMembers={tagged}
                      taggedByLabel={!isOwned ? `Tagged by ${getFullName(author)}` : undefined}
                      onPressAuthor={
                        !isOwned ? () => onSelectMember(author.id) : undefined
                      }
                      onPressTaggedMember={(id) => onSelectMember(id)}
                      onEdit={
                        isOwned
                          ? () => {
                              setEditingHighlight(h);
                              setHighlightModalVisible(true);
                            }
                          : undefined
                      }
                      onDelete={isOwned ? () => handleDeleteHighlight(h) : undefined}
                    />
                  );
                })}
              </View>
            )}
          </View>

          <View style={{ height: 32 }} />
        </ScrollView>

        <HighlightFormModal
          visible={highlightModalVisible}
          memberId={member.id}
          editingHighlight={editingHighlight}
          onClose={() => {
            setHighlightModalVisible(false);
            setEditingHighlight(null);
          }}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    minHeight: 60,
  },
  topIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: 999,
  },
  editBtnText: {
    color: '#0F766E',
    fontWeight: '700',
    fontSize: 14,
  },
  deleteIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickBarBtn: {
    flex: 1,
    minWidth: 105,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  quickBarText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  quickBarPrimary: {
    flex: 1,
    minWidth: 120,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0F766E',
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  quickBarPrimaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  toast: {
    position: 'absolute',
    top: 66,
    alignSelf: 'center',
    zIndex: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0F172A',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    maxWidth: 760,
    width: '100%',
    alignSelf: 'center',
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  heroInfo: {
    flex: 1,
    gap: 6,
  },
  heroName: {
    fontSize: 21,
    fontWeight: '800',
    color: '#0F172A',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  nickBadge: {
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  nickBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F766E',
  },
  genderBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  genderBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  ageBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ageBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  occupationText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '500',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionHeaderBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  smallActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 12,
    minHeight: 38,
    borderRadius: 999,
  },
  smallActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
  },
  smallPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0F766E',
    paddingHorizontal: 12,
    minHeight: 38,
    borderRadius: 999,
  },
  smallPrimaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  infoItem: {
    minWidth: 140,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    marginTop: 2,
  },
  mutedText: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 19,
  },
  relContainer: {
    gap: 12,
  },
  relGroup: {
    gap: 6,
  },
  partnershipStack: {
    gap: 10,
  },
  partnershipCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
    gap: 10,
  },
  partnershipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  partnerName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  partnerSub: {
    fontSize: 12,
    color: '#64748B',
  },
  partnerStatusPill: {
    backgroundColor: '#FCE7F3',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  partnerStatusFormer: {
    backgroundColor: '#EDE9FE',
  },
  partnerStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#BE185D',
  },
  partnerStatusFormerText: {
    color: '#6D28D9',
  },
  partnerChildrenRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  relGroupLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  relChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  relChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    minHeight: 40,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  relChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  contactList: {
    gap: 10,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  contactMain: {
    flex: 1,
  },
  contactBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 12,
    minHeight: 40,
    borderRadius: 999,
  },
  quickActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
  },
  quickIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  notesStack: {
    gap: 10,
  },
  noteBlock: {
    gap: 4,
  },
  noteBody: {
    fontSize: 14,
    color: '#1E293B',
    lineHeight: 20,
  },
  medicalBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  medicalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  medicalTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
  },
  medicalBody: {
    fontSize: 14,
    color: '#78350F',
    lineHeight: 20,
  },
  timelineControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  sortBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  emptyTimeline: {
    alignItems: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  timelineList: {
    gap: 12,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineRail: {
    width: 16,
    alignItems: 'center',
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 6,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#E2E8F0',
    marginTop: 4,
  },
  timelineCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 12,
    gap: 6,
  },
  timelineCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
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
  timelineDate: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  timelineTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  timelineDesc: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 19,
  },
  timelineFooter: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 4,
  },
  timelineAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timelineActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
});
