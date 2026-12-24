import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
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

import { useFamilyStore } from '@/store/FamilyContext';
import { Highlight, HighlightCategory } from '@/types/family';
import { isValidImageInput, pickImagesFromDevice } from '@/utils/media';
import { HIGHLIGHT_CATEGORY_META } from '@/utils/constants';
import { isValidIsoDate } from '@/utils/treeHelpers';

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
  const { addHighlight, updateHighlight } = useFamilyStore();

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [category, setCategory] = useState<HighlightCategory>('milestone');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [pickingPhotos, setPickingPhotos] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!visible) return;
    setErrors({});
    setPhotoUrlInput('');
    if (editingHighlight) {
      setTitle(editingHighlight.title);
      setDate(editingHighlight.date);
      setCategory(editingHighlight.category);
      setDescription(editingHighlight.description);
      setPhotos(editingHighlight.photos ?? []);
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
      });
    } else {
      addHighlight(memberId, {
        title,
        date,
        category,
        description,
        photos,
      });
    }
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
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

            <Text style={styles.label}>Date (YYYY-MM-DD) *</Text>
            <TextInput
              style={[styles.input, errors.date && styles.inputError]}
              placeholder="2024-06-15"
              placeholderTextColor="#94A3B8"
              value={date}
              onChangeText={setDate}
            />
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
                      <Image source={{ uri }} style={styles.thumbImage} contentFit="cover" />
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
                Attach photos from your device or paste an image URL to create a social-style memory
                post.
              </Text>
            )}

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
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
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
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
  },
  saveText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  content: {
    padding: 16,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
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
});
