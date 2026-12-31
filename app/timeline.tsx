import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HighlightPostCard } from '@/components/HighlightPostCard';
import { useFamilyStore } from '@/store/FamilyContext';
import { HighlightCategory } from '@/types/family';
import { HIGHLIGHT_CATEGORY_META } from '@/utils/constants';
import {
  formatDateDisplay,
  getUpcomingMilestones,
} from '@/utils/treeHelpers';

export default function GlobalTimelineScreen() {
  const router = useRouter();
  const { families, members } = useFamilyStore();
  const [selectedCategory, setSelectedCategory] = useState<HighlightCategory | 'all'>('all');

  const familyMap = useMemo(() => new Map(families.map((f) => [f.id, f.name])), [families]);

  const upcoming = useMemo(
    () => getUpcomingMilestones(families, members, 90),
    [families, members]
  );

  const allHighlights = useMemo(() => {
    const items = members.flatMap((m) =>
      m.highlights.map((h) => ({
        highlight: h,
        member: m,
        familyName: familyMap.get(m.familyId) ?? 'Family',
      }))
    );
    return items
      .filter((item) => selectedCategory === 'all' || item.highlight.category === selectedCategory)
      .sort((a, b) => b.highlight.date.localeCompare(a.highlight.date));
  }, [familyMap, members, selectedCategory]);

  const categories: (HighlightCategory | 'all')[] = [
    'all',
    'birthday',
    'anniversary',
    'graduation',
    'milestone',
    'memory',
    'memorial',
  ];

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#0F172A" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Milestones & Timeline</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.sectionTitle}>Upcoming in Next 90 Days</Text>
          {upcoming.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                No upcoming birthdays, anniversaries, or memorials in the next 90 days.
              </Text>
            </View>
          ) : (
            <View style={styles.cardList}>
              {upcoming.map((item) => {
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
                    style={styles.card}
                    onPress={() =>
                      router.push({
                        pathname: '/family/[id]',
                        params: { id: item.familyId, memberId: item.memberId },
                      })
                    }
                  >
                    <View style={styles.cardTop}>
                      <View style={[styles.badge, { backgroundColor: meta.bg }]}>
                        <Ionicons name={meta.icon as any} size={13} color={meta.color} />
                        <Text style={[styles.badgeText, { color: meta.color }]}>{meta.label}</Text>
                      </View>
                      <Text style={styles.countdown}>{countdown}</Text>
                    </View>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <Text style={styles.cardSub}>
                      {item.memberName} ({item.familyName}) ·{' '}
                      {formatDateDisplay(item.nextOccurrence)}
                    </Text>
                    {item.description ? (
                      <Text style={styles.cardDesc}>{item.description}</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <Text style={[styles.sectionTitle, { marginTop: 10 }]}>All Recorded Highlights</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.filterRow}>
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                const label = cat === 'all' ? 'All' : HIGHLIGHT_CATEGORY_META[cat].label;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.filterPill, active && styles.filterPillActive]}
                    onPress={() => setSelectedCategory(cat)}
                  >
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {allHighlights.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No highlights recorded for this filter yet.</Text>
            </View>
          ) : (
            <View style={styles.cardList}>
              {allHighlights.map(({ highlight, member, familyName }) => {
                const tagged = (highlight.taggedMemberIds ?? [])
                  .map((tid) => members.find((m) => m.id === tid))
                  .filter((m): m is typeof member => Boolean(m));
                return (
                  <HighlightPostCard
                    key={highlight.id}
                    highlight={highlight}
                    member={member}
                    familyName={familyName}
                    taggedMembers={tagged}
                    onPressAuthor={() =>
                      router.push({
                        pathname: '/family/[id]',
                        params: { id: member.familyId, memberId: member.id },
                      })
                    }
                    onPressTaggedMember={(tid) =>
                      router.push({
                        pathname: '/family/[id]',
                        params: { id: member.familyId, memberId: tid },
                      })
                    }
                  />
                );
              })}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  content: {
    padding: 16,
    gap: 12,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
    paddingBottom: 36,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  filterPill: {
    paddingHorizontal: 14,
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  filterPillActive: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
  cardList: {
    gap: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  countdown: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  cardSub: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  cardDesc: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 4,
  },
  memberLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
});
