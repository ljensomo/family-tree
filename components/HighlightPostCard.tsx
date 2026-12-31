import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useState } from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Highlight, Member } from '@/types/family';
import { HIGHLIGHT_CATEGORY_META } from '@/utils/constants';
import { resolveImageSource } from '@/utils/media';
import { formatDateDisplay, formatTimestampDisplay, getFullName } from '@/utils/treeHelpers';

interface HighlightPostCardProps {
  highlight: Highlight;
  member: Member;
  familyName?: string;
  taggedMembers?: Member[];
  taggedByLabel?: string;
  onPressAuthor?: () => void;
  onPressTaggedMember?: (memberId: string) => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function HighlightPostCard({
  highlight,
  member,
  familyName,
  taggedMembers = [],
  taggedByLabel,
  onPressAuthor,
  onPressTaggedMember,
  onEdit,
  onDelete,
}: HighlightPostCardProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const insets = useSafeAreaInsets();
  const meta = HIGHLIGHT_CATEGORY_META[highlight.category];
  const photos = highlight.photos ?? [];
  const addedTimestamp = formatTimestampDisplay(highlight.createdAt);

  const renderGallery = () => {
    if (photos.length === 0) return null;

    if (photos.length === 1) {
      return (
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => setLightboxIndex(0)}
          style={styles.singlePhotoWrap}
        >
          <Image source={resolveImageSource(photos[0])} style={styles.singlePhoto} contentFit="cover" />
        </TouchableOpacity>
      );
    }

    if (photos.length === 2) {
      return (
        <View style={styles.twoGrid}>
          {photos.map((uri, idx) => (
            <TouchableOpacity
              key={`${uri}_${idx}`}
              activeOpacity={0.92}
              onPress={() => setLightboxIndex(idx)}
              style={styles.twoGridCell}
            >
              <Image source={resolveImageSource(uri)} style={styles.gridPhoto} contentFit="cover" />
            </TouchableOpacity>
          ))}
        </View>
      );
    }

    const extraCount = photos.length - 3;
    return (
      <View style={styles.multiGrid}>
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => setLightboxIndex(0)}
          style={styles.multiLeadCell}
        >
          <Image source={resolveImageSource(photos[0])} style={styles.gridPhoto} contentFit="cover" />
        </TouchableOpacity>
        <View style={styles.multiSideCol}>
          <TouchableOpacity
            activeOpacity={0.92}
            onPress={() => setLightboxIndex(1)}
            style={styles.multiSideCell}
          >
            <Image source={resolveImageSource(photos[1])} style={styles.gridPhoto} contentFit="cover" />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.92}
            onPress={() => setLightboxIndex(2)}
            style={styles.multiSideCell}
          >
            <Image source={resolveImageSource(photos[2])} style={styles.gridPhoto} contentFit="cover" />
            {extraCount > 0 ? (
              <View style={styles.moreOverlay}>
                <Text style={styles.moreOverlayText}>+{extraCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.card}>
      {taggedByLabel ? (
        <View style={styles.taggedBanner}>
          <Ionicons name="pricetag-outline" size={13} color="#0F766E" />
          <Text style={styles.taggedBannerText}>{taggedByLabel}</Text>
        </View>
      ) : null}

      {/* Social-style Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.authorRow}
          disabled={!onPressAuthor}
          onPress={onPressAuthor}
          activeOpacity={onPressAuthor ? 0.75 : 1}
        >
          <Avatar member={member} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.authorName} numberOfLines={1}>
              {getFullName(member)}
            </Text>
            <Text style={styles.metaSub} numberOfLines={1}>
              {formatDateDisplay(highlight.date) || highlight.date}
              {familyName ? ` · ${familyName}` : ''}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={[styles.catBadge, { backgroundColor: meta.bg }]}>
          <Ionicons name={meta.icon as any} size={13} color={meta.color} />
          <Text style={[styles.catText, { color: meta.color }]}>{meta.label}</Text>
        </View>
      </View>

      {/* Media Gallery */}
      {renderGallery()}

      {/* Post Title, Caption, Tagged People & Created Timestamp */}
      <View style={styles.body}>
        <Text style={styles.title}>{highlight.title}</Text>
        {highlight.description ? (
          <Text style={styles.description}>{highlight.description}</Text>
        ) : null}

        {taggedMembers.length > 0 ? (
          <View style={styles.taggedSection}>
            <View style={styles.taggedLabelRow}>
              <Ionicons name="people-outline" size={13} color="#64748B" />
              <Text style={styles.taggedLabel}>With</Text>
            </View>
            <View style={styles.taggedChipsRow}>
              {taggedMembers.map((tm) => (
                <TouchableOpacity
                  key={tm.id}
                  style={styles.taggedChip}
                  disabled={!onPressTaggedMember}
                  onPress={() => onPressTaggedMember?.(tm.id)}
                  activeOpacity={onPressTaggedMember ? 0.75 : 1}
                >
                  <Avatar member={tm} size={22} />
                  <Text style={styles.taggedChipText} numberOfLines={1}>
                    {getFullName(tm)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}

        {addedTimestamp ? (
          <View style={styles.createdMetaRow}>
            <Ionicons name="time-outline" size={12} color="#94A3B8" />
            <Text style={styles.createdMetaText}>Added {addedTimestamp}</Text>
          </View>
        ) : null}
      </View>

      {/* Footer Actions */}
      {onEdit || onDelete ? (
        <View style={styles.footer}>
          {onEdit ? (
            <TouchableOpacity style={styles.actionBtn} onPress={onEdit}>
              <Ionicons name="create-outline" size={16} color="#475569" />
              <Text style={styles.actionText}>Edit</Text>
            </TouchableOpacity>
          ) : null}
          {onDelete ? (
            <TouchableOpacity style={styles.actionBtn} onPress={onDelete}>
              <Ionicons name="trash-outline" size={16} color="#DC2626" />
              <Text style={[styles.actionText, { color: '#DC2626' }]}>Delete</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {/* Fullscreen Lightbox Modal */}
      {lightboxIndex !== null && photos[lightboxIndex] ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setLightboxIndex(null)}
        >
          <View
            style={[
              styles.lightboxBackdrop,
              {
                paddingTop: Math.max(20, insets.top + 12),
                paddingBottom: Math.max(24, insets.bottom + 12),
              },
            ]}
          >
            <View style={styles.lightboxTopBar}>
              <Text style={styles.lightboxCounter}>
                {lightboxIndex + 1} / {photos.length}
              </Text>
              <TouchableOpacity
                onPress={() => setLightboxIndex(null)}
                style={styles.lightboxCloseBtn}
                accessibilityLabel="Close photo preview"
              >
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.lightboxStage}>
              <Image
                source={resolveImageSource(photos[lightboxIndex])}
                style={styles.lightboxImage}
                contentFit="contain"
              />
            </View>

            <View style={styles.lightboxBottom}>
              <Text style={styles.lightboxTitle}>{highlight.title}</Text>
              {photos.length > 1 ? (
                <View style={styles.lightboxNav}>
                  <TouchableOpacity
                    style={[
                      styles.navCircle,
                      lightboxIndex === 0 && styles.navCircleDisabled,
                    ]}
                    disabled={lightboxIndex === 0}
                    onPress={() => setLightboxIndex((i) => (i !== null && i > 0 ? i - 1 : i))}
                    accessibilityLabel="Previous photo"
                  >
                    <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.navCircle,
                      lightboxIndex === photos.length - 1 && styles.navCircleDisabled,
                    ]}
                    disabled={lightboxIndex === photos.length - 1}
                    onPress={() =>
                      setLightboxIndex((i) =>
                        i !== null && i < photos.length - 1 ? i + 1 : i
                      )
                    }
                    accessibilityLabel="Next photo"
                  >
                    <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 10,
  },
  authorRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  authorName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  metaSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  catText: {
    fontSize: 11,
    fontWeight: '700',
  },
  singlePhotoWrap: {
    width: '100%',
    height: 230,
    backgroundColor: '#0F172A',
  },
  singlePhoto: {
    width: '100%',
    height: '100%',
  },
  twoGrid: {
    flexDirection: 'row',
    gap: 3,
    height: 200,
    backgroundColor: '#E2E8F0',
  },
  twoGridCell: {
    flex: 1,
    height: '100%',
  },
  multiGrid: {
    flexDirection: 'row',
    gap: 3,
    height: 220,
    backgroundColor: '#E2E8F0',
  },
  multiLeadCell: {
    flex: 1.4,
    height: '100%',
  },
  multiSideCol: {
    flex: 1,
    gap: 3,
    height: '100%',
  },
  multiSideCell: {
    flex: 1,
    position: 'relative',
  },
  gridPhoto: {
    width: '100%',
    height: '100%',
  },
  moreOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  moreOverlayText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  body: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  description: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
  },
  taggedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#CCFBF1',
  },
  taggedBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  taggedSection: {
    marginTop: 6,
    gap: 6,
  },
  taggedLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  taggedLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  taggedChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  taggedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  taggedChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },
  createdMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  createdMetaText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.96)',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  lightboxTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lightboxCounter: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '700',
  },
  lightboxCloseBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lightboxStage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 12,
  },
  lightboxImage: {
    width: '100%',
    height: '100%',
  },
  lightboxBottom: {
    alignItems: 'center',
    gap: 12,
  },
  lightboxTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  lightboxNav: {
    flexDirection: 'row',
    gap: 20,
  },
  navCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  navCircleDisabled: {
    opacity: 0.35,
  },
});
