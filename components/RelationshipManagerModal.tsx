import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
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
import { useFamilyStore } from '@/store/FamilyContext';
import { Member, PartnershipStatus, RelationshipType } from '@/types/family';
import {
  getFullName,
  getMemberRelations,
  getPartnershipLabel,
  getPartnershipStatus,
} from '@/utils/treeHelpers';

const PARTNER_STATUSES: PartnershipStatus[] = ['current', 'former', 'widowed', 'partner'];

interface RelationshipManagerModalProps {
  visible: boolean;
  memberId: string | null;
  onClose: () => void;
  onCreateNewRelative: (relatedMemberId: string, relation: RelationshipType) => void;
}

const RELATION_TYPES: { type: RelationshipType; label: string; helper: string }[] = [
  { type: 'parent', label: 'Parent', helper: 'Add or link a parent of' },
  { type: 'spouse', label: 'Partner', helper: 'Add or link a spouse/partner of' },
  { type: 'child', label: 'Child', helper: 'Add or link a child of' },
  { type: 'sibling', label: 'Sibling', helper: 'Add or link a sibling of' },
];

export function RelationshipManagerModal({
  visible,
  memberId,
  onClose,
  onCreateNewRelative,
}: RelationshipManagerModalProps) {
  const { members, linkRelationship, unlinkRelationship, updatePartnershipMeta } = useFamilyStore();
  const [activeType, setActiveType] = useState<RelationshipType>('child');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  if (!member || !relations) {
    return null;
  }

  const alreadyLinkedSet = new Set<string>([
    member.id,
    ...relations.parents.map((m) => m.id),
    ...relations.spouses.map((m) => m.id),
    ...relations.children.map((m) => m.id),
    ...relations.siblings.map((m) => m.id),
  ]);

  const candidates = familyMembers.filter((m) => !alreadyLinkedSet.has(m.id));

  const currentForType: Member[] =
    activeType === 'parent'
      ? relations.parents
      : activeType === 'spouse'
      ? relations.spouses
      : activeType === 'child'
      ? relations.children
      : relations.siblings;

  const handleLink = (targetId: string) => {
    setErrorMsg(null);
    const res = linkRelationship(member.id, targetId, activeType);
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView
        edges={Platform.OS === 'ios' ? ['bottom', 'left', 'right'] : ['top', 'bottom', 'left', 'right']}
        style={styles.root}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Manage Relationships</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeText}>Done</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.focusCard}>
            <Avatar member={member} size={46} />
            <View style={{ flex: 1 }}>
              <Text style={styles.focusName}>{getFullName(member)}</Text>
              <Text style={styles.focusSub}>
                {RELATION_TYPES.find((r) => r.type === activeType)?.helper} {member.firstName}
              </Text>
            </View>
          </View>

          <View style={styles.tabRow}>
            {RELATION_TYPES.map((rt) => {
              const active = activeType === rt.type;
              return (
                <TouchableOpacity
                  key={rt.type}
                  style={[styles.tabBtn, active && styles.tabBtnActive]}
                  onPress={() => {
                    setActiveType(rt.type);
                    setErrorMsg(null);
                  }}
                >
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>{rt.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {errorMsg ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color="#DC2626" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={styles.createNewBtn}
            onPress={() => {
              onClose();
              onCreateNewRelative(member.id, activeType);
            }}
          >
            <Ionicons name="person-add-outline" size={18} color="#FFFFFF" />
            <Text style={styles.createNewText}>
              Create New {RELATION_TYPES.find((r) => r.type === activeType)?.label}
            </Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>
            Current {RELATION_TYPES.find((r) => r.type === activeType)?.label}s ({currentForType.length})
          </Text>

          {currentForType.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No linked {activeType}s yet.</Text>
            </View>
          ) : (
            <View style={styles.listCard}>
              {currentForType.map((rel) => {
                // Note: shared-parent siblings might not be in explicit siblingIds; unlink only if explicit or parent-linked
                const isExplicitSibling =
                  activeType !== 'sibling' || member.siblingIds.includes(rel.id);
                const partnerStatus =
                  activeType === 'spouse' ? getPartnershipStatus(member, rel.id) : null;
                return (
                  <View key={rel.id} style={styles.memberBlock}>
                    <View style={styles.memberRow}>
                      <Avatar member={rel} size={38} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.memberName}>{getFullName(rel)}</Text>
                        <Text style={styles.memberMeta}>
                          {activeType === 'sibling' && !isExplicitSibling
                            ? 'Shared parent sibling'
                            : activeType === 'spouse' && partnerStatus
                            ? `${getPartnershipLabel(partnerStatus)} Partner`
                            : rel.birthDate || 'Member'}
                        </Text>
                      </View>
                      {isExplicitSibling ? (
                        <TouchableOpacity
                          style={styles.unlinkBtn}
                          onPress={() => unlinkRelationship(member.id, rel.id, activeType)}
                        >
                          <Ionicons name="close-circle-outline" size={16} color="#DC2626" />
                          <Text style={styles.unlinkText}>Unlink</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    {activeType === 'spouse' && partnerStatus ? (
                      <View style={styles.statusRow}>
                        {PARTNER_STATUSES.map((st) => {
                          const active = partnerStatus === st;
                          return (
                            <TouchableOpacity
                              key={st}
                              style={[styles.statusChip, active && styles.statusChipActive]}
                              onPress={() =>
                                updatePartnershipMeta(member.id, rel.id, { status: st })
                              }
                            >
                              <Text
                                style={[
                                  styles.statusChipText,
                                  active && styles.statusChipTextActive,
                                ]}
                              >
                                {getPartnershipLabel(st)}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}

          <Text style={styles.sectionTitle}>Link Existing Family Member</Text>
          {candidates.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                Everyone else in this family is already linked to {member.firstName}.
              </Text>
            </View>
          ) : (
            <View style={styles.listCard}>
              {candidates.map((cand) => (
                <View key={cand.id} style={styles.memberRow}>
                  <Avatar member={cand} size={38} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.memberName}>{getFullName(cand)}</Text>
                    <Text style={styles.memberMeta}>
                      {cand.birthDate ? `Born ${cand.birthDate}` : cand.occupation || 'Family member'}
                    </Text>
                  </View>
                  <TouchableOpacity style={styles.linkBtn} onPress={() => handleLink(cand.id)}>
                    <Ionicons name="link" size={15} color="#0F766E" />
                    <Text style={styles.linkText}>Link</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 60,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeBtn: {
    backgroundColor: '#0F766E',
    paddingHorizontal: 18,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: 999,
  },
  closeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  content: {
    padding: 16,
    gap: 14,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  focusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  focusName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  focusSub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    padding: 4,
    borderRadius: 12,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: 9,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  tabTextActive: {
    color: '#0F766E',
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 12,
    borderRadius: 12,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  createNewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F766E',
    paddingVertical: 12,
    borderRadius: 12,
  },
  createNewText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 13,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  memberBlock: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  statusChip: {
    paddingHorizontal: 12,
    minHeight: 34,
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  statusChipActive: {
    backgroundColor: '#FCE7F3',
    borderColor: '#DB2777',
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  statusChipTextActive: {
    color: '#BE185D',
    fontWeight: '700',
  },
  memberName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  memberMeta: {
    fontSize: 12,
    color: '#64748B',
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 14,
    minHeight: 40,
    borderRadius: 999,
  },
  linkText: {
    color: '#0F766E',
    fontSize: 13,
    fontWeight: '700',
  },
  unlinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 12,
    minHeight: 40,
    borderRadius: 999,
  },
  unlinkText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '700',
  },
});
