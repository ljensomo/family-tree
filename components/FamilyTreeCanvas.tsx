import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Path, Rect, Text as SvgText } from 'react-native-svg';

import { Avatar } from '@/components/Avatar';
import { Member } from '@/types/family';
import { getFullName, getMemberRelations, getPartnershipLabel, getPartnershipStatus } from '@/utils/treeHelpers';
import { computeFamilyTreeLayout, PositionedNode } from '@/utils/treeLayout';

interface FamilyTreeCanvasProps {
  members: Member[];
  selectedMemberId: string | null;
  onSelectMember: (memberId: string | null) => void;
  onOpenProfile: (memberId: string) => void;
  onQuickAddRelative: (memberId: string) => void;
}

const MIN_SCALE = 0.35;
const MAX_SCALE = 1.85;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function FamilyTreeCanvas({
  members,
  selectedMemberId,
  onSelectMember,
  onOpenProfile,
  onQuickAddRelative,
}: FamilyTreeCanvasProps) {
  const layout = useMemo(() => computeFamilyTreeLayout(members), [members]);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });

  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const transformRef = useRef(transform);
  transformRef.current = transform;

  const panStartRef = useRef({ x: 0, y: 0 });
  const pinchStartRef = useRef<{ dist: number; scale: number } | null>(null);
  const hasAutoFittedRef = useRef(false);

  const updateTransform = useCallback(
    (next: { x: number; y: number; scale: number }) => {
      const clamped = {
        ...next,
        scale: clamp(next.scale, MIN_SCALE, MAX_SCALE),
      };
      transformRef.current = clamped;
      setTransform(clamped);
    },
    []
  );

  const fitTreeToViewport = useCallback(
    (vp = viewport) => {
      if (vp.width <= 0 || vp.height <= 0 || layout.nodes.length === 0) return;
      const scaleX = (vp.width - 32) / layout.width;
      const scaleY = (vp.height - 90) / layout.height;
      const fitScale = clamp(Math.min(scaleX, scaleY, 1.05), MIN_SCALE, 1.15);
      const x = (vp.width - layout.width * fitScale) / 2;
      const y = Math.max(16, (vp.height - layout.height * fitScale) / 2 - 20);
      updateTransform({ x, y, scale: fitScale });
    },
    [layout.height, layout.nodes.length, layout.width, updateTransform, viewport]
  );

  useEffect(() => {
    if (viewport.width > 0 && viewport.height > 0 && !hasAutoFittedRef.current && layout.nodes.length > 0) {
      hasAutoFittedRef.current = true;
      fitTreeToViewport(viewport);
    }
  }, [fitTreeToViewport, layout.nodes.length, viewport]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== viewport.width || height !== viewport.height) {
      setViewport({ width, height });
    }
  };

  const centerOnNode = useCallback(
    (node: PositionedNode) => {
      if (viewport.width <= 0 || viewport.height <= 0) return;
      const scale = Math.max(transformRef.current.scale, 0.85);
      const nodeCenterX = node.x + node.width / 2;
      const nodeCenterY = node.y + node.height / 2;
      updateTransform({
        x: viewport.width / 2 - nodeCenterX * scale,
        y: viewport.height / 2 - nodeCenterY * scale - 24,
        scale,
      });
    },
    [updateTransform, viewport.height, viewport.width]
  );

  const zoomBy = useCallback(
    (delta: number) => {
      const curr = transformRef.current;
      const nextScale = clamp(curr.scale + delta, MIN_SCALE, MAX_SCALE);
      if (viewport.width <= 0 || viewport.height <= 0) {
        updateTransform({ ...curr, scale: nextScale });
        return;
      }
      const cx = viewport.width / 2;
      const cy = viewport.height / 2;
      const ratio = nextScale / curr.scale;
      updateTransform({
        x: cx - (cx - curr.x) * ratio,
        y: cy - (cy - curr.y) * ratio,
        scale: nextScale,
      });
    },
    [updateTransform, viewport.height, viewport.width]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) =>
          gestureState.numberActiveTouches >= 2 ||
          Math.abs(gestureState.dx) > 5 ||
          Math.abs(gestureState.dy) > 5,
        onPanResponderGrant: (evt) => {
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            const dx = touches[0].pageX - touches[1].pageX;
            const dy = touches[0].pageY - touches[1].pageY;
            pinchStartRef.current = {
              dist: Math.hypot(dx, dy),
              scale: transformRef.current.scale,
            };
          } else {
            pinchStartRef.current = null;
          }
          panStartRef.current = {
            x: transformRef.current.x,
            y: transformRef.current.y,
          };
        },
        onPanResponderMove: (evt, gestureState) => {
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            const dx = touches[0].pageX - touches[1].pageX;
            const dy = touches[0].pageY - touches[1].pageY;
            const dist = Math.hypot(dx, dy);
            if (!pinchStartRef.current) {
              pinchStartRef.current = { dist, scale: transformRef.current.scale };
            }
            const nextScale = clamp(
              pinchStartRef.current.scale * (dist / Math.max(1, pinchStartRef.current.dist)),
              MIN_SCALE,
              MAX_SCALE
            );
            updateTransform({
              ...transformRef.current,
              scale: nextScale,
            });
            return;
          }

          updateTransform({
            ...transformRef.current,
            x: panStartRef.current.x + gestureState.dx,
            y: panStartRef.current.y + gestureState.dy,
          });
        },
        onPanResponderRelease: () => {
          pinchStartRef.current = null;
        },
      }),
    [updateTransform]
  );

  // Relationship highlight lookup for selected member
  const selectedRelations = useMemo(() => {
    if (!selectedMemberId) return null;
    const rel = getMemberRelations(selectedMemberId, members);
    return {
      parentIds: new Set(rel.parents.map((m) => m.id)),
      spouseIds: new Set(rel.spouses.map((m) => m.id)),
      childIds: new Set(rel.children.map((m) => m.id)),
      siblingIds: new Set(rel.siblings.map((m) => m.id)),
      counts: {
        parents: rel.parents.length,
        spouses: rel.spouses.length,
        children: rel.children.length,
        siblings: rel.siblings.length,
      },
    };
  }, [members, selectedMemberId]);

  const selectedMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) ?? null,
    [members, selectedMemberId]
  );

  const getRelationTag = (memberId: string): { label: string; bg: string; fg: string } | null => {
    if (!selectedMemberId || !selectedRelations || !selectedMember) return null;
    if (memberId === selectedMemberId) {
      return { label: 'Selected', bg: '#1E293B', fg: '#FFFFFF' };
    }
    if (selectedRelations.parentIds.has(memberId)) {
      return { label: 'Parent', bg: '#DBEAFE', fg: '#1D4ED8' };
    }
    if (selectedRelations.spouseIds.has(memberId)) {
      const status = getPartnershipStatus(selectedMember, memberId);
      const isFormer = status === 'former' || status === 'widowed';
      return {
        label:
          status === 'current'
            ? 'Partner'
            : `${getPartnershipLabel(status)} Partner`,
        bg: isFormer ? '#EDE9FE' : '#FCE7F3',
        fg: isFormer ? '#6D28D9' : '#BE185D',
      };
    }
    if (selectedRelations.childIds.has(memberId)) {
      return { label: 'Child', bg: '#D1FAE5', fg: '#047857' };
    }
    if (selectedRelations.siblingIds.has(memberId)) {
      return { label: 'Sibling', bg: '#FEF3C7', fg: '#B45309' };
    }
    return null;
  };

  const webWheelProps =
    Platform.OS === 'web'
      ? {
          onWheel: (e: any) => {
            e.preventDefault?.();
            const delta = e.deltaY < 0 ? 0.1 : -0.1;
            zoomBy(delta);
          },
        }
      : {};

  return (
    <View style={styles.container} onLayout={handleLayout} {...webWheelProps}>
      {/* Interactive Pan/Zoom Canvas */}
      <View style={styles.canvasArea} {...panResponder.panHandlers}>
        <TouchableOpacity
          activeOpacity={1}
          style={StyleSheet.absoluteFill}
          onPress={() => onSelectMember(null)}
        />
        <View
          pointerEvents="box-none"
          style={[
            styles.world,
            {
              width: layout.width,
              height: layout.height,
              transform: [
                { translateX: transform.x },
                { translateY: transform.y },
                { scale: transform.scale },
              ],
            },
          ]}
        >
          {/* SVG Connecting Lines */}
          <Svg
            width={layout.width}
            height={layout.height}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          >
            {layout.parentChildEdges.map((edge) => {
              const isRelated =
                selectedMemberId !== null &&
                (edge.childId === selectedMemberId || edge.parentIds.includes(selectedMemberId));
              const stroke = isRelated
                ? '#2563EB'
                : selectedMemberId
                ? '#E2E8F0'
                : '#94A3B8';
              return (
                <Path
                  key={edge.id}
                  d={edge.path}
                  stroke={stroke}
                  strokeWidth={isRelated ? 3 : 2}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}

            {layout.spouseEdges.map((edge) => {
              const isRelated =
                selectedMemberId !== null &&
                (edge.aId === selectedMemberId || edge.bId === selectedMemberId);
              const isFormer = edge.status === 'former' || edge.status === 'widowed';
              const stroke = isRelated
                ? isFormer
                  ? '#7C3AED'
                  : '#DB2777'
                : selectedMemberId
                ? '#E2E8F0'
                : isFormer
                ? '#94A3B8'
                : '#CBD5E1';
              return (
                <React.Fragment key={edge.id}>
                  <Path
                    d={edge.path}
                    stroke={stroke}
                    strokeWidth={isRelated ? 3 : 2.5}
                    strokeDasharray={isFormer ? '5,4' : undefined}
                    fill="none"
                  />
                  {isFormer ? (
                    <>
                      <Rect
                        x={edge.midX - 20}
                        y={edge.midY - 9}
                        width={40}
                        height={18}
                        rx={9}
                        fill="#FFFFFF"
                        stroke={stroke}
                        strokeWidth={1.5}
                      />
                      <SvgText
                        x={edge.midX}
                        y={edge.midY + 3.5}
                        fontSize={9}
                        fontWeight="700"
                        fill={isRelated ? '#6D28D9' : '#64748B'}
                        textAnchor="middle"
                      >
                        {edge.status === 'widowed' ? 'Widowed' : 'Former'}
                      </SvgText>
                    </>
                  ) : (
                    <Circle
                      cx={edge.midX}
                      cy={edge.midY}
                      r={6}
                      fill={isRelated ? '#DB2777' : '#FFFFFF'}
                      stroke={stroke}
                      strokeWidth={2}
                    />
                  )}
                </React.Fragment>
              );
            })}

            {layout.siblingEdges.map((edge) => {
              const isRelated =
                selectedMemberId !== null &&
                (edge.aId === selectedMemberId || edge.bId === selectedMemberId);
              const stroke = isRelated ? '#D97706' : '#CBD5E1';
              return (
                <Path
                  key={edge.id}
                  d={edge.path}
                  stroke={stroke}
                  strokeWidth={isRelated ? 2.5 : 1.75}
                  strokeDasharray="6,4"
                  fill="none"
                />
              );
            })}
          </Svg>

          {/* Member Cards */}
          {layout.nodes.map((node) => {
            const relTag = getRelationTag(node.member.id);
            const isSelected = node.member.id === selectedMemberId;
            const isDimmed = Boolean(selectedMemberId && !relTag);
            const birthYear = node.member.birthDate?.slice(0, 4);
            const deathYear = node.member.deathDate?.slice(0, 4);
            const yearsLabel = birthYear
              ? deathYear
                ? `${birthYear}–${deathYear}`
                : `b. ${birthYear}`
              : node.member.occupation || 'Member';

            return (
              <TouchableOpacity
                key={node.member.id}
                activeOpacity={0.85}
                onPress={() => {
                  onSelectMember(node.member.id);
                }}
                style={[
                  styles.nodeCard,
                  {
                    left: node.x,
                    top: node.y,
                    width: node.width,
                    height: node.height,
                  },
                  isSelected && styles.nodeSelected,
                  relTag && !isSelected && { borderColor: relTag.fg, borderWidth: 2 },
                  isDimmed && styles.nodeDimmed,
                ]}
              >
                {relTag ? (
                  <View style={[styles.relationBadge, { backgroundColor: relTag.bg }]}>
                    <Text style={[styles.relationBadgeText, { color: relTag.fg }]}>
                      {relTag.label}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.nodeInner}>
                  <Avatar member={node.member} size={38} />
                  <View style={styles.nodeTextCol}>
                    <Text style={styles.nodeName} numberOfLines={1}>
                      {getFullName(node.member)}
                    </Text>
                    {node.member.nickname ? (
                      <Text style={styles.nodeNick} numberOfLines={1}>
                        “{node.member.nickname}”
                      </Text>
                    ) : null}
                    <Text style={styles.nodeMeta} numberOfLines={1}>
                      {yearsLabel}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Top-left Legend / Generation Counter */}
      <View style={styles.topBadge}>
        <Ionicons name="git-network-outline" size={14} color="#0F766E" />
        <Text style={styles.topBadgeText}>
          {members.length} {members.length === 1 ? 'Member' : 'Members'} · {layout.generationCount}{' '}
          {layout.generationCount === 1 ? 'Gen' : 'Gens'}
        </Text>
      </View>

      {/* Top-right Zoom & Fit Controls */}
      <View style={styles.zoomControls}>
        <TouchableOpacity style={styles.zoomBtn} onPress={() => zoomBy(0.18)} accessibilityLabel="Zoom in">
          <Ionicons name="add" size={18} color="#1E293B" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.zoomBtn} onPress={() => zoomBy(-0.18)} accessibilityLabel="Zoom out">
          <Ionicons name="remove" size={18} color="#1E293B" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.zoomBtn}
          onPress={() => fitTreeToViewport()}
          accessibilityLabel="Fit tree to screen"
        >
          <Ionicons name="scan-outline" size={17} color="#1E293B" />
        </TouchableOpacity>
        <View style={styles.zoomPctWrap}>
          <Text style={styles.zoomPctText}>{Math.round(transform.scale * 100)}%</Text>
        </View>
      </View>

      {/* Bottom Selected Member Quick Inspector */}
      {selectedMember && selectedRelations ? (
        <View style={styles.inspectorBar}>
          <View style={styles.inspectorTop}>
            <View style={styles.inspectorIdentity}>
              <Avatar member={selectedMember} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={styles.inspectorName} numberOfLines={1}>
                  {getFullName(selectedMember)}
                </Text>
                <Text style={styles.inspectorStats} numberOfLines={1}>
                  {selectedRelations.counts.parents} Parents · {selectedRelations.counts.spouses}{' '}
                  Partner · {selectedRelations.counts.children} Children ·{' '}
                  {selectedRelations.counts.siblings} Siblings
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.inspectorClose}
              onPress={() => onSelectMember(null)}
            >
              <Ionicons name="close" size={18} color="#64748B" />
            </TouchableOpacity>
          </View>

          <View style={styles.inspectorActions}>
            <TouchableOpacity
              style={styles.inspectorPrimaryBtn}
              onPress={() => onOpenProfile(selectedMember.id)}
            >
              <Ionicons name="person-circle-outline" size={16} color="#FFFFFF" />
              <Text style={styles.inspectorPrimaryText}>View Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.inspectorSecondaryBtn}
              onPress={() => onQuickAddRelative(selectedMember.id)}
            >
              <Ionicons name="link-outline" size={16} color="#0F766E" />
              <Text style={styles.inspectorSecondaryText}>Link / Add Relative</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.inspectorIconBtn}
              onPress={() => {
                const node = layout.nodeMap[selectedMember.id];
                if (node) centerOnNode(node);
              }}
            >
              <Ionicons name="locate-outline" size={17} color="#334155" />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.hintPill}>
          <Ionicons name="hand-left-outline" size={13} color="#475569" />
          <Text style={styles.hintText}>
            Drag to pan · {Platform.OS === 'web' ? 'Scroll' : 'Pinch'} to zoom · Tap a member to
            trace & inspect
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    position: 'relative',
  },
  canvasArea: {
    flex: 1,
    overflow: 'hidden',
  },
  world: {
    position: 'absolute',
    left: 0,
    top: 0,
    transformOrigin: 'top left',
  },
  nodeCard: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 8,
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  nodeSelected: {
    borderColor: '#0F766E',
    borderWidth: 2.5,
    shadowColor: '#0F766E',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  nodeDimmed: {
    opacity: 0.42,
  },
  nodeInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nodeTextCol: {
    flex: 1,
    justifyContent: 'center',
  },
  nodeName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  nodeNick: {
    fontSize: 11,
    color: '#0F766E',
    fontStyle: 'italic',
  },
  nodeMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  relationBadge: {
    position: 'absolute',
    top: -10,
    right: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  relationBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  topBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.94)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  topBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  zoomControls: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 4,
    gap: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  zoomBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  zoomPctWrap: {
    alignItems: 'center',
    paddingVertical: 2,
  },
  zoomPctText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  hintPill: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  hintText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  inspectorBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 8,
    gap: 10,
  },
  inspectorTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  inspectorIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inspectorName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  inspectorStats: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  inspectorClose: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  inspectorActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inspectorPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0F766E',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  inspectorPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  inspectorSecondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  inspectorSecondaryText: {
    color: '#0F766E',
    fontSize: 13,
    fontWeight: '700',
  },
  inspectorIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
