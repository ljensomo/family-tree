import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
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

import { Avatar } from '@/components/Avatar';
import { useFamilyStore } from '@/store/FamilyContext';
import { Highlight, HighlightCategory } from '@/types/family';
import { HIGHLIGHT_CATEGORY_META } from '@/utils/constants';
import {
  isValidImageInput,
  pickImagesFromDevice,
  resolveImageSource,
  SAMPLE_HIGHLIGHT_PHOTOS,
} from '@/utils/media';
import { getFullName, isValidIsoDate } from '@/utils/treeHelpers';

interface HighlightFormModalProps {
  visible: boolean;
  memberId: string;
  editingHighlight?: Highlight | null;
  onClose: () => void;
}

const CATEGORIES = Object.keys(HIGHLIGHT_CATEGORY_META) as HighlightCategory[];

export function HighlightFormModal({
  visible,
  memberId,
  editingHighlight,
  onClose,
}: HighlightFormModalProps) {
  const { members, addHighlight, updateHighlight } = useFamilyStore();

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [category, setCategory] = useState<HighlightCategory>('milestone');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [taggedMemberIds, setTaggedMemberIds] = useState<string[]>([]);
  const [tagSearch, setTagSearch] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [pickingPhotos, setPickingPhotos] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const author = useMemo(() => members.find((m) => m.id === memberId) ?? null, [memberId, members]);

  const taggableMembers = useMemo(() => {
    if (!author) return [];
    return members
      .filter((m) => m.familyId === author.familyId && m.id !== author.id)
      .sort((a, b) => getFullName(a).localeCompare(getFullName(b)));
  }, [author, members]);

  const filteredTaggableMembers = useMemo(() => {
    const q = tagSearch.trim().toLowerCase();
    if (!q) return taggableMembers;
    return taggableMembers.filter(
      (m) =>
        getFullName(m).toLowerCase().includes(q) ||
        (m.nickname?.toLowerCase().includes(q) ?? false)
    );
  }, [tagSearch, taggableMembers]);

  useEffect(() => {
    if (!visible) return;
    setErrors({});
    setPhotoUrlInput('');
    setTagSearch('');
    if (editingHighlight) {
      setTitle(editingHighlight.title);
      setDate(editingHighlight.date);
      setCategory(editingHighlight.category);
      setDescription(editingHighlight.description);
      setPhotos(editingHighlight.photos ?? []);
      setTaggedMemberIds(editingHighlight.taggedMemberIds ?? []);
    } else {
      const today = new Date();
      const isoToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(today.getDate()).padStart(2, '0')}`;
      setTitle('');
      setDate(isoToday);
      setCategory('milestone');
      setDescription('');
      setPhotos([]);
      setTaggedMemberIds([]);
    }
  }, [editingHighlight, visible]);

  const handlePickPhotos = async () => {
    setPickingPhotos(true);
    try {
      const picked = await pickImagesFromDevice({
        allowsMultiple: true,
        maxWebDimension: 960,
      });
      if (picked.length > 0) {
        setPhotos((prev) => [...prev, ...picked]);
      }
    } finally {
      setPickingPhotos(false);
    }
  };

  const handleAddPhotoUrl = () => {
    const trimmed = photoUrlInput.trim();
    if (!trimmed) return;
    if (!isValidImageInput(trimmed)) {
      setErrors((prev) => ({
        ...prev,
        photoUrl: 'Enter a valid http(s):// or data:image/... URL.',
      }));
      return;
    }
    setPhotos((prev) => [...prev, trimmed]);
    setPhotoUrlInput('');
    setErrors((prev) => {
      const next = { ...prev };
      delete next.photoUrl;
      return next;
    });
  };

  const removePhotoAt = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleSamplePhoto = (sampleUri: string) => {
    setPhotos((prev) =>
      prev.includes(sampleUri) ? prev.filter((u) => u !== sampleUri) : [...prev, sampleUri]
    );
  };

  const toggleTagMember = (id: string) => {
    setTaggedMemberIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = () => {
    const nextErrors: Record<string, string> = {};
    if (!title.trim()) {
      nextErrors.title = 'Title is required.';
    }
    if (!date.trim() || !isValidIsoDate(date)) {
      nextErrors.date = 'Enter a valid date in YYYY-MM-DD format.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (editingHighlight) {
      updateHighlight(memberId, editingHighlight.id, {
        title,
        date,
        category,
        description,
        photos,
        taggedMemberIds,
      });
    } else {
      addHighlight(memberId, {
        title,
        date,
        category,
        description,
        photos,
        taggedMemberIds,
      });
    }
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView
        edges={Platform.OS === 'ios' ? ['bottom', 'left', 'right'] : ['top', 'bottom', 'left', 'right']}
        style={styles.root}
      >
        <KeyboardAvoidingView
          style={styles.root}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {editingHighlight ? 'Edit Highlight Post' : 'New Highlight Post'}
            </Text>
            <TouchableOpacity onPress={handleSave} style={styles.savePill}>
              <Text style={styles.saveText}>Post</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.card}>
              <Text style={styles.label}>Title *</Text>
              <TextInput
                style={[styles.input, errors.title && styles.inputError]}
                placeholder="e.g. College Graduation, 25th Anniversary"
                placeholderTextColor="#94A3B8"
                value={title}
                onChangeText={setTitle}
              />
              {errors.title ? <Text style={styles.errorText}>{errors.title}</Text> : null}

              <Text style={styles.label}>Event Date (YYYY-MM-DD) *</Text>
              <TextInput
                style={[styles.input, errors.date && styles.inputError]}
                placeholder="2024-06-15"
                placeholderTextColor="#94A3B8"
                value={date}
                onChangeText={setDate}
              />
              <Text style={styles.helperText}>
                Kept as the milestone or memory date; when the post was added is recorded
                automatically.
              </Text>
              {errors.date ? <Text style={styles.errorText}>{errors.date}</Text> : null}

            <Text style={styles.label}>Category / Tag</Text>
            <View style={styles.tagGrid}>
              {CATEGORIES.map((cat) => {
                const meta = HIGHLIGHT_CATEGORY_META[cat];
                const active = category === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.tagChip,
                      active && { backgroundColor: meta.bg, borderColor: meta.color },
                    ]}
                    onPress={() => setCategory(cat)}
                  >
                    <Ionicons
                      name={meta.icon as any}
                      size={15}
                      color={active ? meta.color : '#64748B'}
                    />
                    <Text style={[styles.tagText, active && { color: meta.color, fontWeight: '700' }]}>
                      {meta.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Caption / Story</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Share the story, location, or special memory..."
              placeholderTextColor="#94A3B8"
              multiline
              value={description}
              onChangeText={setDescription}
            />

            <View style={styles.photoSectionHeader}>
              <Text style={styles.label}>Photos ({photos.length})</Text>
              <TouchableOpacity
                style={styles.pickPhotoBtn}
                onPress={handlePickPhotos}
                disabled={pickingPhotos}
              >
                <Ionicons name="images-outline" size={16} color="#FFFFFF" />
                <Text style={styles.pickPhotoText}>
                  {pickingPhotos ? 'Loading...' : 'Add Photos'}
                </Text>
              </TouchableOpacity>
            </View>

            {photos.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.photoStrip}>
                  {photos.map((uri, idx) => (
                    <View key={`${uri}_${idx}`} style={styles.thumbWrap}>
                      <Image source={resolveImageSource(uri)} style={styles.thumbImage} contentFit="cover" />
                      <TouchableOpacity
                        style={styles.thumbRemoveBtn}
                        onPress={() => removePhotoAt(idx)}
                      >
                        <Ionicons name="close" size={14} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </ScrollView>
            ) : (
              <Text style={styles.helperText}>
                Attach photos from your device, pick a sample image below, or paste an image URL.
              </Text>
            )}

            <Text style={styles.sampleHeading}>Sample Milestone Images (Tap to attach)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.sampleStrip}>
                {SAMPLE_HIGHLIGHT_PHOTOS.map((sample) => {
                  const selected = photos.includes(sample.uri);
                  return (
                    <TouchableOpacity
                      key={sample.uri}
                      style={[styles.sampleCard, selected && styles.sampleCardSelected]}
                      onPress={() => toggleSamplePhoto(sample.uri)}
                      activeOpacity={0.85}
                    >
                      <Image source={sample.source} style={styles.sampleThumb} contentFit="cover" />
                      {selected ? (
                        <View style={styles.sampleCheckBadge}>
                          <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                        </View>
                      ) : null}
                      <Text
                        style={[styles.sampleLabel, selected && styles.sampleLabelSelected]}
                        numberOfLines={1}
                      >
                        {sample.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.urlRow}>
              <TextInput
                style={[styles.input, { flex: 1 }, errors.photoUrl && styles.inputError]}
                placeholder="Or paste image URL (https://...)"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                value={photoUrlInput}
                onChangeText={setPhotoUrlInput}
              />
              <TouchableOpacity style={styles.addUrlBtn} onPress={handleAddPhotoUrl}>
                <Text style={styles.addUrlText}>Add</Text>
              </TouchableOpacity>
            </View>
            {errors.photoUrl ? <Text style={styles.errorText}>{errors.photoUrl}</Text> : null}

            {/* Tag People Section */}
            <View style={styles.tagPeopleHeader}>
              <Text style={styles.label}>
                Tag People {taggedMemberIds.length > 0 ? `(${taggedMemberIds.length})` : ''}
              </Text>
              {taggedMemberIds.length > 0 ? (
                <TouchableOpacity
                  onPress={() => setTaggedMemberIds([])}
                  style={styles.clearTagsBtn}
                >
                  <Text style={styles.clearTagsText}>Clear</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {taggableMembers.length === 0 ? (
              <Text style={styles.helperText}>
                Add more members to this family to tag them in {author?.firstName ?? 'this'}
                &apos;s highlights.
              </Text>
            ) : (
              <>
                {taggableMembers.length > 5 ? (
                  <View style={styles.tagSearchWrap}>
                    <Ionicons name="search-outline" size={16} color="#64748B" />
                    <TextInput
                      style={styles.tagSearchInput}
                      placeholder="Filter family members..."
                      placeholderTextColor="#94A3B8"
                      value={tagSearch}
                      onChangeText={setTagSearch}
                    />
                    {tagSearch ? (
                      <TouchableOpacity onPress={() => setTagSearch('')}>
                        <Ionicons name="close-circle" size={16} color="#94A3B8" />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                ) : null}

                {filteredTaggableMembers.length === 0 ? (
                  <Text style={styles.helperText}>No matching family members found.</Text>
                ) : (
                  <View style={styles.tagPeopleGrid}>
                    {filteredTaggableMembers.map((cand) => {
                      const isTagged = taggedMemberIds.includes(cand.id);
                      return (
                        <TouchableOpacity
                          key={cand.id}
                          style={[styles.personTagChip, isTagged && styles.personTagChipActive]}
                          onPress={() => toggleTagMember(cand.id)}
                          activeOpacity={0.85}
                        >
                          <Avatar member={cand} size={24} />
                          <Text
                            style={[
                              styles.personTagName,
                              isTagged && styles.personTagNameActive,
                            ]}
                            numberOfLines={1}
                          >
                            {getFullName(cand)}
                          </Text>
                          <Ionicons
                            name={isTagged ? 'checkmark-circle' : 'add-circle-outline'}
                            size={16}
                            color={isTagged ? '#0F766E' : '#94A3B8'}
                          />
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </>
            )}
          </View>

          <TouchableOpacity style={styles.bottomPublishBtn} onPress={handleSave}>
            <Text style={styles.bottomPublishText}>
              {editingHighlight ? 'Save Highlight' : 'Publish Highlight'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 60,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerBtn: {
    minHeight: 44,
    minWidth: 64,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  cancelText: {
    fontSize: 15,
    color: '#64748B',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  savePill: {
    backgroundColor: '#0F766E',
    paddingHorizontal: 18,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: 999,
  },
  saveText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 14,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  bottomPublishBtn: {
    backgroundColor: '#0F766E',
    minHeight: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomPublishText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginTop: 4,
  },
  helperText: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0F172A',
  },
  inputError: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  textArea: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '500',
  },
  tagGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  tagText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
  },
  photoSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  pickPhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0F766E',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  pickPhotoText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  photoStrip: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 4,
  },
  thumbWrap: {
    width: 96,
    height: 96,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  thumbRemoveBtn: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  urlRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  addUrlBtn: {
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 10,
  },
  addUrlText: {
    color: '#0F766E',
    fontSize: 13,
    fontWeight: '700',
  },
  sampleHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginTop: 4,
  },
  sampleStrip: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 4,
  },
  sampleCard: {
    width: 102,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
    position: 'relative',
  },
  sampleCardSelected: {
    borderColor: '#0F766E',
    backgroundColor: '#F0FDFA',
  },
  sampleThumb: {
    width: '100%',
    height: 64,
  },
  sampleCheckBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#0F766E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sampleLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
    textAlign: 'center',
    paddingVertical: 5,
    paddingHorizontal: 4,
  },
  sampleLabelSelected: {
    color: '#0F766E',
    fontWeight: '700',
  },
  tagPeopleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  clearTagsBtn: {
    minHeight: 34,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  clearTagsText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  tagSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 42,
  },
  tagSearchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    paddingVertical: 6,
  },
  tagPeopleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  personTagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    maxWidth: '100%',
  },
  personTagChipActive: {
    backgroundColor: '#F0FDFA',
    borderColor: '#0F766E',
  },
  personTagName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    flexShrink: 1,
  },
  personTagNameActive: {
    color: '#0F766E',
    fontWeight: '700',
  },
});
