import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FamilyTreeCanvas } from '@/components/FamilyTreeCanvas';
import { MemberFormModal } from '@/components/MemberFormModal';
import { MemberProfileModal } from '@/components/MemberProfileModal';
import { RelationshipManagerModal } from '@/components/RelationshipManagerModal';
import { useFamilyStore } from '@/store/FamilyContext';
import { Member, RelationshipType } from '@/types/family';

export default function DedicatedFamilyTreeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { families, members } = useFamilyStore();

  const family = useMemo(() => families.find((f) => f.id === id) ?? null, [families, id]);
  const familyMembers = useMemo(
    () => members.filter((m) => m.familyId === id),
    [id, members]
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [presetLink, setPresetLink] = useState<{
    relatedMemberId: string;
    relation: RelationshipType;
  } | null>(null);
  const [relModalId, setRelModalId] = useState<string | null>(null);

  if (!family) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={styles.emptyScreen}>
          <Text style={styles.emptyTitle}>Family not found</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.replace('/')}>
            <Text style={styles.primaryText}>Back to Dashboard</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#0F172A" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={1}>
              {family.name} Tree
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => {
              setEditingMember(null);
              setPresetLink(null);
              setFormVisible(true);
            }}
          >
            <Ionicons name="person-add-outline" size={16} color="#FFFFFF" />
            <Text style={styles.addText}>Add</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          {familyMembers.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="git-network-outline" size={38} color="#0F766E" />
              <Text style={styles.emptyTitle}>Your tree is empty</Text>
              <Text style={styles.emptySub}>Add the first member to begin mapping your family.</Text>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  setEditingMember(null);
                  setPresetLink(null);
                  setFormVisible(true);
                }}
              >
                <Text style={styles.primaryText}>Add First Member</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FamilyTreeCanvas
              members={familyMembers}
              selectedMemberId={selectedId}
              onSelectMember={setSelectedId}
              onOpenProfile={setProfileId}
              onQuickAddRelative={setRelModalId}
            />
          )}
        </View>

        <MemberProfileModal
          visible={Boolean(profileId)}
          memberId={profileId}
          onClose={() => setProfileId(null)}
          onSelectMember={(nextId) => {
            setProfileId(nextId);
            setSelectedId(nextId);
          }}
          onEditMember={(memberToEdit) => {
            setEditingMember(memberToEdit);
            setPresetLink(null);
            setFormVisible(true);
          }}
          onManageRelationships={setRelModalId}
        />

        <MemberFormModal
          visible={formVisible}
          familyId={family.id}
          editingMember={editingMember}
          presetLink={presetLink}
          onClose={() => {
            setFormVisible(false);
            setEditingMember(null);
            setPresetLink(null);
          }}
          onSaved={(saved) => setSelectedId(saved.id)}
        />

        <RelationshipManagerModal
          visible={Boolean(relModalId)}
          memberId={relModalId}
          onClose={() => setRelModalId(null)}
          onCreateNewRelative={(relatedMemberId, relation) => {
            setEditingMember(null);
            setPresetLink({ relatedMemberId, relation });
            setFormVisible(true);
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
  emptyScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0F766E',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  addText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  body: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 28,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    gap: 10,
    maxWidth: 380,
    alignSelf: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  emptySub: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
  primaryBtn: {
    backgroundColor: '#0F766E',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 6,
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
