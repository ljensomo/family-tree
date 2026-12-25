import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppLogo } from '@/components/AppLogo';
import { DisplayNameOnboarding } from '@/components/DisplayNameOnboarding';
import { useFamilyStore } from '@/store/FamilyContext';
import { Family } from '@/types/family';
import { HIGHLIGHT_CATEGORY_META } from '@/utils/constants';
import { formatDateDisplay, getUpcomingMilestones } from '@/utils/treeHelpers';
import { computeFamilyTreeLayout } from '@/utils/treeLayout';

function confirmDelete(title: string, message: string, onConfirm: () => void) {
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

export default function HomeScreen() {
  const router = useRouter();
  const {
    isLoading,
    userName,
    hasCompletedOnboarding,
    setUserName,
    families,
    members,
    deleteFamily,
  } = useFamilyStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [draftName, setDraftName] = useState(userName);
  const [nameError, setNameError] = useState<string | null>(null);

  const upcomingMilestones = useMemo(
    () => getUpcomingMilestones(families, members, 90),
    [families, members]
  );

  const totalHighlights = useMemo(
    () => members.reduce((sum, m) => sum + m.highlights.length, 0),
    [members]
  );

  const filteredFamilies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return families;
    return families.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q)
    );
  }, [families, searchQuery]);

  const handleDeleteFamily = (family: Family) => {
    const count = members.filter((m) => m.familyId === family.id).length;
    confirmDelete(
      'Delete Family',
      `Delete "${family.name}" and its ${count} ${count === 1 ? 'member' : 'members'}? This cannot be undone.`,
      () => deleteFamily(family.id)
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#0F766E" />
        <Text style={styles.loadingText}>Loading your family trees...</Text>
      </SafeAreaView>
    );
  }

  if (!hasCompletedOnboarding) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <DisplayNameOnboarding onComplete={setUserName} />
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.safeArea}>
        {/* Top Navigation */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <AppLogo size={40} borderRadius={12} />
            <View>
              <Text style={styles.brandTitle}>Lineage</Text>
              <Text style={styles.brandSubtitle}>Family Tree & Milestones</Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.profilePill}
              onPress={() => {
                setDraftName(userName);
                setNameError(null);
                setNameModalVisible(true);
              }}
            >
              <Ionicons name="person-circle-outline" size={18} color="#0F766E" />
              <Text style={styles.profilePillText} numberOfLines={1}>
                {userName}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Hero Greeting + Primary Actions */}
          <View style={styles.heroCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.greeting}>Welcome back, {userName}</Text>
              <Text style={styles.greetingSub}>
                Explore lineages, manage profiles, and commemorate family milestones.
              </Text>
            </View>

            <View style={styles.heroButtons}>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => router.push('/register-family')}
              >
                <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>New Family</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => router.push('/timeline')}
              >
                <Ionicons name="calendar-outline" size={18} color="#0F766E" />
                <Text style={styles.secondaryBtnText}>Timeline</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Quick Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{families.length}</Text>
              <Text style={styles.statLabel}>Families</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{members.length}</Text>
              <Text style={styles.statLabel}>Members</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{totalHighlights}</Text>
              <Text style={styles.statLabel}>Highlights</Text>
            </View>
          </View>

          {/* Upcoming Anniversaries & Milestones */}
          {upcomingMilestones.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Upcoming Milestones</Text>
                <TouchableOpacity onPress={() => router.push('/timeline')}>
                  <Text style={styles.sectionLink}>See all</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.milestoneScroll}
              >
                {upcomingMilestones.slice(0, 8).map((item) => {
                  const meta = HIGHLIGHT_CATEGORY_META[item.category];
                  const countdown =
                    item.daysUntil === 0
                      ? 'Today'
                      : item.daysUntil === 1
                      ? 'Tomorrow'
                      : `In ${item.daysUntil} days`;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.milestoneCard}
                      onPress={() =>
                        router.push({
                          pathname: '/family/[id]',
                          params: { id: item.familyId, memberId: item.memberId },
                        })
                      }
                    >
                      <View style={styles.milestoneTop}>
                        <View style={[styles.milestoneTag, { backgroundColor: meta.bg }]}>
                          <Ionicons name={meta.icon as any} size={13} color={meta.color} />
                          <Text style={[styles.milestoneTagText, { color: meta.color }]}>
                            {meta.label}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.countdownText,
                            item.daysUntil <= 7 && { color: '#0F766E' },
                          ]}
                        >
                          {countdown}
                        </Text>
                      </View>
                      <Text style={styles.milestoneTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={styles.milestoneSub} numberOfLines={1}>
                        {item.memberName} · {formatDateDisplay(item.nextOccurrence)}
                      </Text>
                      {item.description ? (
                        <Text style={styles.milestoneDesc} numberOfLines={1}>
                          {item.description}
                        </Text>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          {/* Families Directory */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Your Families</Text>
            </View>

            {families.length > 0 ? (
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color="#64748B" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search families..."
                  placeholderTextColor="#94A3B8"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery ? (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={18} color="#94A3B8" />
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}

            {families.length === 0 ? (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconWrap}>
                  <Ionicons name="people-outline" size={34} color="#0F766E" />
                </View>
                <Text style={styles.emptyTitle}>Start Your First Family Tree</Text>
                <Text style={styles.emptyBody}>
                  Create a family to begin mapping generations, linking relatives, storing contact
                  details, and celebrating milestones.
                </Text>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => router.push('/register-family')}
                >
                  <Ionicons name="add" size={18} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Create Family</Text>
                </TouchableOpacity>
              </View>
            ) : filteredFamilies.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No matching families</Text>
                <Text style={styles.emptyBody}>Try a different search term.</Text>
              </View>
            ) : (
              <View style={styles.familyList}>
                {filteredFamilies.map((family) => {
                  const famMembers = members.filter((m) => m.familyId === family.id);
                  const famHighlights = famMembers.reduce(
                    (acc, m) => acc + m.highlights.length,
                    0
                  );
                  const genCount =
                    famMembers.length > 0
                      ? computeFamilyTreeLayout(famMembers).generationCount
                      : 0;

                  return (
                    <View key={family.id} style={styles.familyCard}>
                      <TouchableOpacity
                        style={styles.familyCardMain}
                        onPress={() =>
                          router.push({
                            pathname: '/family/[id]',
                            params: { id: family.id },
                          })
                        }
                      >
                        <View style={styles.familyMonogram}>
                          <Text style={styles.familyMonogramText}>
                            {family.name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.familyInfo}>
                          <Text style={styles.familyName}>{family.name}</Text>
                          {family.description ? (
                            <Text style={styles.familyDesc} numberOfLines={2}>
                              {family.description}
                            </Text>
                          ) : null}
                          <View style={styles.metaPills}>
                            <View style={styles.metaPill}>
                              <Ionicons name="people-outline" size={12} color="#0F766E" />
                              <Text style={styles.metaPillText}>
                                {famMembers.length}{' '}
                                {famMembers.length === 1 ? 'member' : 'members'}
                              </Text>
                            </View>
                            {genCount > 0 ? (
                              <View style={styles.metaPill}>
                                <Ionicons name="layers-outline" size={12} color="#2563EB" />
                                <Text style={[styles.metaPillText, { color: '#1D4ED8' }]}>
                                  {genCount} {genCount === 1 ? 'gen' : 'gens'}
                                </Text>
                              </View>
                            ) : null}
                            <View style={styles.metaPill}>
                              <Ionicons name="sparkles-outline" size={12} color="#D97706" />
                              <Text style={[styles.metaPillText, { color: '#B45309' }]}>
                                {famHighlights}
                              </Text>
                            </View>
                          </View>
                        </View>
                      </TouchableOpacity>

                      <View style={styles.familyFooter}>
                        <TouchableOpacity
                          style={styles.openTreeBtn}
                          onPress={() =>
                            router.push({
                              pathname: '/family/[id]',
                              params: { id: family.id, tab: 'tree' },
                            })
                          }
                        >
                          <Ionicons name="git-network-outline" size={15} color="#0F766E" />
                          <Text style={styles.openTreeText}>Open Tree</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.openMembersBtn}
                          onPress={() =>
                            router.push({
                              pathname: '/family/[id]',
                              params: { id: family.id, tab: 'members' },
                            })
                          }
                        >
                          <Ionicons name="list-outline" size={15} color="#334155" />
                          <Text style={styles.openMembersText}>Members</Text>
                        </TouchableOpacity>

                        <View style={styles.cardIcons}>
                          <TouchableOpacity
                            style={styles.iconSquareBtn}
                            onPress={() =>
                              router.push({
                                pathname: '/register-family',
                                params: { familyId: family.id },
                              })
                            }
                            accessibilityLabel={`Edit ${family.name}`}
                          >
                            <Ionicons name="create-outline" size={16} color="#475569" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.iconSquareBtn, { backgroundColor: '#FEF2F2' }]}
                            onPress={() => handleDeleteFamily(family)}
                            accessibilityLabel={`Delete ${family.name}`}
                          >
                            <Ionicons name="trash-outline" size={16} color="#DC2626" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Edit Greeting Name Modal */}
        <Modal
          visible={nameModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setNameModalVisible(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>Your Display Name</Text>
              <TextInput
                style={[styles.modalInput, nameError && styles.modalInputError]}
                value={draftName}
                onChangeText={(value) => {
                  setDraftName(value);
                  if (nameError && value.trim()) setNameError(null);
                }}
                placeholder="Enter your name"
                placeholderTextColor="#94A3B8"
              />
              {nameError ? <Text style={styles.modalErrorText}>{nameError}</Text> : null}
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancel}
                  onPress={() => setNameModalVisible(false)}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalSave}
                  onPress={() => {
                    if (!draftName.trim()) {
                      setNameError('Display name cannot be empty.');
                      return;
                    }
                    setUserName(draftName);
                    setNameError(null);
                    setNameModalVisible(false);
                  }}
                >
                  <Text style={styles.modalSaveText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#475569',
    fontSize: 15,
    fontWeight: '600',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  brandSubtitle: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: 999,
    maxWidth: 165,
  },
  profilePillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
  },
  scrollContent: {
    padding: 16,
    gap: 18,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
    paddingBottom: 36,
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 14,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
  },
  greetingSub: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 20,
  },
  heroButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#0F766E',
    paddingHorizontal: 18,
    minHeight: 46,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 18,
    minHeight: 46,
    borderRadius: 12,
  },
  secondaryBtnText: {
    color: '#0F766E',
    fontWeight: '700',
    fontSize: 14,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
  },
  milestoneScroll: {
    gap: 10,
    paddingRight: 8,
  },
  milestoneCard: {
    width: 240,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  milestoneTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  milestoneTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  milestoneTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  countdownText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  milestoneTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },
  milestoneSub: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  milestoneDesc: {
    fontSize: 12,
    color: '#64748B',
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
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 28,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    gap: 10,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 360,
    marginBottom: 4,
  },
  familyList: {
    gap: 12,
  },
  familyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 14,
  },
  familyCardMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  familyMonogram: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: '#0F766E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  familyMonogramText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  familyInfo: {
    flex: 1,
    gap: 4,
  },
  familyName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  familyDesc: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  metaPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  metaPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
  },
  familyFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  openTreeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: 12,
  },
  openTreeText: {
    color: '#0F766E',
    fontSize: 13,
    fontWeight: '700',
  },
  openMembersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: 12,
  },
  openMembersText: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
  },
  cardIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 'auto',
  },
  iconSquareBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    gap: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  modalInputError: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  modalErrorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancel: {
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  modalCancelText: {
    color: '#475569',
    fontWeight: '700',
  },
  modalSave: {
    paddingHorizontal: 18,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#0F766E',
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
