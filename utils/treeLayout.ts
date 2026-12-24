import { Member, PartnershipStatus } from '@/types/family';
import { getPartnershipStatus } from '@/utils/treeHelpers';

export const NODE_WIDTH = 158;
export const NODE_HEIGHT = 90;
export const SPOUSE_GAP = 42;
export const H_GAP = 44;
export const V_GAP = 98;
export const CANVAS_PADDING = 64;

export interface PositionedNode {
  member: Member;
  x: number;
  y: number;
  width: number;
  height: number;
  generation: number;
}

export interface SpouseEdge {
  id: string;
  aId: string;
  bId: string;
  status: PartnershipStatus;
  path: string;
  midX: number;
  midY: number;
  childAnchorX: number;
  childAnchorY: number;
  isBypass: boolean;
}

export interface ParentChildEdge {
  id: string;
  parentIds: string[];
  childId: string;
  path: string;
}

export interface SiblingEdge {
  id: string;
  aId: string;
  bId: string;
  path: string;
}

export interface TreeLayoutResult {
  nodes: PositionedNode[];
  nodeMap: Record<string, PositionedNode>;
  spouseEdges: SpouseEdge[];
  parentChildEdges: ParentChildEdge[];
  siblingEdges: SiblingEdge[];
  width: number;
  height: number;
  generationCount: number;
}

interface HorizontalUnit {
  id: string;
  members: Member[];
  generation: number;
  componentIndex: number;
  desiredX: number;
  x: number;
  width: number;
}

function getConnectedComponents(members: Member[]): Member[][] {
  const byId = new Map(members.map((m) => [m.id, m]));
  const visited = new Set<string>();
  const components: Member[][] = [];

  for (const start of members) {
    if (visited.has(start.id)) continue;
    const comp: Member[] = [];
    const queue = [start.id];
    visited.add(start.id);

    while (queue.length > 0) {
      const currId = queue.shift()!;
      const curr = byId.get(currId);
      if (!curr) continue;
      comp.push(curr);

      const neighbors = [
        ...curr.parentIds,
        ...curr.childIds,
        ...curr.spouseIds,
        ...curr.siblingIds,
      ];
      for (const nid of neighbors) {
        if (!visited.has(nid) && byId.has(nid)) {
          visited.add(nid);
          queue.push(nid);
        }
      }
    }
    components.push(comp);
  }

  return components;
}

function assignGenerations(component: Member[]): Map<string, number> {
  const gen = new Map<string, number>();
  const ids = new Set(component.map((m) => m.id));
  for (const m of component) {
    gen.set(m.id, 0);
  }

  const maxIters = Math.max(4, component.length * 3);
  for (let iter = 0; iter < maxIters; iter++) {
    let changed = false;

    for (const m of component) {
      const currGen = gen.get(m.id) ?? 0;

      for (const pid of m.parentIds) {
        if (!ids.has(pid)) continue;
        const pGen = gen.get(pid) ?? 0;
        if (currGen < pGen + 1) {
          gen.set(m.id, pGen + 1);
          changed = true;
        }
      }

      for (const sid of m.spouseIds) {
        if (!ids.has(sid)) continue;
        const sGen = gen.get(sid) ?? 0;
        const mGen = gen.get(m.id) ?? 0;
        if (sGen !== mGen) {
          const target = Math.max(sGen, mGen);
          gen.set(m.id, target);
          gen.set(sid, target);
          changed = true;
        }
      }

      for (const sibId of m.siblingIds) {
        if (!ids.has(sibId)) continue;
        const sibGen = gen.get(sibId) ?? 0;
        const mGen = gen.get(m.id) ?? 0;
        if (sibGen !== mGen) {
          const target = Math.max(sibGen, mGen);
          gen.set(m.id, target);
          gen.set(sibId, target);
          changed = true;
        }
      }
    }

    if (!changed) break;
  }

  let minGen = Infinity;
  for (const v of gen.values()) {
    if (v < minGen) minGen = v;
  }
  if (Number.isFinite(minGen) && minGen !== 0) {
    for (const [id, v] of gen.entries()) {
      gen.set(id, v - minGen);
    }
  }

  return gen;
}

/**
 * Orders a connected spouse cluster so a person with 2+ partners sits centrally
 * between their first/former partner (left) and current/later partners (right).
 */
function buildOrderedSpouseCluster(seed: Member, genMembers: Member[], used: Set<string>): Member[] {
  const genMap = new Map(genMembers.map((m) => [m.id, m]));
  const clusterIds = new Set<string>([seed.id]);
  const queue = [seed.id];

  while (queue.length > 0) {
    const currId = queue.shift()!;
    const curr = genMap.get(currId);
    if (!curr) continue;
    for (const sid of curr.spouseIds) {
      if (genMap.has(sid) && !used.has(sid) && !clusterIds.has(sid)) {
        clusterIds.add(sid);
        queue.push(sid);
      }
    }
  }

  clusterIds.forEach((id) => used.add(id));
  const cluster = Array.from(clusterIds)
    .map((id) => genMap.get(id)!)
    .filter(Boolean);

  if (cluster.length <= 2) {
    return cluster;
  }

  // Find the hub member with the most spouses inside this cluster
  let hub = cluster[0];
  let bestDeg = -1;
  for (const cand of cluster) {
    const deg = cand.spouseIds.filter((sid) => clusterIds.has(sid)).length;
    if (deg > bestDeg) {
      bestDeg = deg;
      hub = cand;
    }
  }

  const partners = cluster
    .filter((m) => m.id !== hub.id)
    .sort((a, b) => {
      const sa = getPartnershipStatus(hub, a.id);
      const sb = getPartnershipStatus(hub, b.id);
      const weight = (s: PartnershipStatus) =>
        s === 'former' ? 0 : s === 'widowed' ? 1 : s === 'partner' ? 2 : 3;
      return weight(sa) - weight(sb);
    });

  // Place first partner on the left of hub, remaining partners to the right: [P1, Hub, P2, P3...]
  if (partners.length >= 2) {
    return [partners[0], hub, ...partners.slice(1)];
  }
  return [hub, ...partners];
}

export function computeFamilyTreeLayout(members: Member[]): TreeLayoutResult {
  if (members.length === 0) {
    return {
      nodes: [],
      nodeMap: {},
      spouseEdges: [],
      parentChildEdges: [],
      siblingEdges: [],
      width: 600,
      height: 400,
      generationCount: 0,
    };
  }

  const components = getConnectedComponents(members);
  const memberCompIndex = new Map<string, number>();
  const globalGen = new Map<string, number>();

  components.forEach((comp, idx) => {
    const compGens = assignGenerations(comp);
    comp.forEach((m) => {
      memberCompIndex.set(m.id, idx);
      globalGen.set(m.id, compGens.get(m.id) ?? 0);
    });
  });

  let maxGen = 0;
  for (const g of globalGen.values()) {
    if (g > maxGen) maxGen = g;
  }

  // Group members per generation into Couple / Multi-partner / Single units
  const unitsByGen: HorizontalUnit[][] = Array.from({ length: maxGen + 1 }, () => []);
  const unitByMemberId = new Map<string, HorizontalUnit>();

  for (let g = 0; g <= maxGen; g++) {
    const genMembers = members
      .filter((m) => (globalGen.get(m.id) ?? 0) === g)
      .sort((a, b) => {
        const ca = memberCompIndex.get(a.id) ?? 0;
        const cb = memberCompIndex.get(b.id) ?? 0;
        if (ca !== cb) return ca - cb;
        return (a.birthDate ?? '9999').localeCompare(b.birthDate ?? '9999');
      });

    const used = new Set<string>();
    for (const m of genMembers) {
      if (used.has(m.id)) continue;
      const unitMembers = buildOrderedSpouseCluster(m, genMembers, used);

      const width =
        unitMembers.length * NODE_WIDTH + Math.max(0, unitMembers.length - 1) * SPOUSE_GAP;
      const unit: HorizontalUnit = {
        id: unitMembers.map((u) => u.id).join('__'),
        members: unitMembers,
        generation: g,
        componentIndex: memberCompIndex.get(m.id) ?? 0,
        desiredX: 0,
        x: 0,
        width,
      };
      unitsByGen[g].push(unit);
      unitMembers.forEach((um) => unitByMemberId.set(um.id, unit));
    }
  }

  // Initial placement for generation 0
  let cursorX = CANVAS_PADDING;
  for (let i = 0; i < unitsByGen[0].length; i++) {
    const u = unitsByGen[0][i];
    if (i > 0 && unitsByGen[0][i - 1].componentIndex !== u.componentIndex) {
      cursorX += H_GAP;
    }
    u.x = cursorX;
    u.desiredX = cursorX;
    cursorX += u.width + H_GAP;
  }

  const getMemberX = (memberId: string): number | null => {
    const unit = unitByMemberId.get(memberId);
    if (!unit) return null;
    const idx = unit.members.findIndex((m) => m.id === memberId);
    if (idx < 0) return null;
    return unit.x + idx * (NODE_WIDTH + SPOUSE_GAP);
  };

  // Downward placement: order each generation by exact parent pair X so children of different partners don't cross
  for (let g = 1; g <= maxGen; g++) {
    const rowUnits = unitsByGen[g];
    rowUnits.forEach((u, index) => {
      const parentCenters: number[] = [];
      for (const um of u.members) {
        const umParents = um.parentIds
          .map((pid) => getMemberX(pid))
          .filter((x): x is number => x !== null);
        if (umParents.length === 2) {
          parentCenters.push((umParents[0] + umParents[1]) / 2 + NODE_WIDTH / 2);
        } else if (umParents.length === 1) {
          parentCenters.push(umParents[0] + NODE_WIDTH / 2);
        }
      }
      if (parentCenters.length > 0) {
        const avg = parentCenters.reduce((a, b) => a + b, 0) / parentCenters.length;
        u.desiredX = avg - u.width / 2;
      } else {
        u.desiredX = CANVAS_PADDING + index * (NODE_WIDTH + H_GAP);
      }
    });

    rowUnits.sort((a, b) => {
      if (a.componentIndex !== b.componentIndex) return a.componentIndex - b.componentIndex;
      return a.desiredX - b.desiredX;
    });

    let minAllowedX = CANVAS_PADDING;
    for (let i = 0; i < rowUnits.length; i++) {
      const u = rowUnits[i];
      if (i > 0 && rowUnits[i - 1].componentIndex !== u.componentIndex) {
        minAllowedX += H_GAP;
      }
      u.x = Math.max(minAllowedX, u.desiredX);
      minAllowedX = u.x + u.width + H_GAP;
    }
  }

  // Upward centering pass
  for (let g = maxGen - 1; g >= 0; g--) {
    const rowUnits = unitsByGen[g];
    for (let i = 0; i < rowUnits.length; i++) {
      const u = rowUnits[i];
      const childCenters: number[] = [];
      for (const um of u.members) {
        for (const cid of um.childIds) {
          const cx = getMemberX(cid);
          if (cx !== null) {
            childCenters.push(cx + NODE_WIDTH / 2);
          }
        }
      }
      if (childCenters.length === 0) continue;

      const minC = Math.min(...childCenters);
      const maxC = Math.max(...childCenters);
      const targetX = (minC + maxC) / 2 - u.width / 2;

      const prevUnit = i > 0 ? rowUnits[i - 1] : null;
      const nextUnit = i < rowUnits.length - 1 ? rowUnits[i + 1] : null;
      const leftBound = prevUnit ? prevUnit.x + prevUnit.width + H_GAP : CANVAS_PADDING;
      const rightBound = nextUnit ? nextUnit.x - H_GAP - u.width : Infinity;

      u.x = Math.max(leftBound, Math.min(rightBound, targetX));
    }
  }

  // Normalize minimum x >= CANVAS_PADDING
  let minX = Infinity;
  for (const row of unitsByGen) {
    for (const u of row) {
      if (u.x < minX) minX = u.x;
    }
  }
  const shiftX = Number.isFinite(minX) ? CANVAS_PADDING - minX : 0;

  const nodes: PositionedNode[] = [];
  const nodeMap: Record<string, PositionedNode> = {};
  let maxX = 0;
  let maxY = 0;

  for (let g = 0; g <= maxGen; g++) {
    const y = CANVAS_PADDING + g * (NODE_HEIGHT + V_GAP);
    for (const u of unitsByGen[g]) {
      u.x += shiftX;
      u.members.forEach((m, idx) => {
        const nx = u.x + idx * (NODE_WIDTH + SPOUSE_GAP);
        const positioned: PositionedNode = {
          member: m,
          x: nx,
          y,
          width: NODE_WIDTH,
          height: NODE_HEIGHT,
          generation: g,
        };
        nodes.push(positioned);
        nodeMap[m.id] = positioned;
        maxX = Math.max(maxX, nx + NODE_WIDTH);
        maxY = Math.max(maxY, y + NODE_HEIGHT);
      });
    }
  }

  // Build Spouse / Multi-Partner Edges
  const spouseEdges: SpouseEdge[] = [];
  const seenSpousePairs = new Set<string>();
  let bypassLane = 0;

  for (const node of nodes) {
    for (const sid of node.member.spouseIds) {
      const other = nodeMap[sid];
      if (!other) continue;
      const pairKey = [node.member.id, sid].sort().join('::');
      if (seenSpousePairs.has(pairKey)) continue;
      seenSpousePairs.add(pairKey);

      const left = node.x <= other.x ? node : other;
      const right = node.x <= other.x ? other : node;
      const status = getPartnershipStatus(left.member, right.member.id);

      const unit = unitByMemberId.get(left.member.id);
      const leftIdx = unit?.members.findIndex((m) => m.id === left.member.id) ?? -1;
      const rightIdx = unit?.members.findIndex((m) => m.id === right.member.id) ?? -1;
      const isDirectlyAdjacent =
        unit && leftIdx !== -1 && rightIdx !== -1 && Math.abs(rightIdx - leftIdx) === 1;

      if (isDirectlyAdjacent) {
        const x1 = left.x + left.width;
        const y1 = left.y + left.height / 2;
        const x2 = right.x;
        const y2 = right.y + right.height / 2;
        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;

        spouseEdges.push({
          id: `sp_${pairKey}`,
          aId: left.member.id,
          bId: right.member.id,
          status,
          path: `M ${x1} ${y1} L ${x2} ${y2}`,
          midX,
          midY,
          childAnchorX: midX,
          childAnchorY: midY,
          isBypass: false,
        });
      } else {
        // 3rd+ partner or cross-unit partner: route overhead arch so line never crosses intermediate cards
        const startX = left.x + left.width * 0.72;
        const startY = left.y;
        const endX = right.x + right.width * 0.5;
        const endY = right.y;
        const archY = Math.min(startY, endY) - (18 + bypassLane * 14);
        bypassLane += 1;

        // Drop children cleanly through the gap just left of `right` so lines don't cut through cards
        const gapDropX = right.x - SPOUSE_GAP * 0.45;
        const midX = (startX + endX) / 2;

        spouseEdges.push({
          id: `sp_${pairKey}`,
          aId: left.member.id,
          bId: right.member.id,
          status,
          path: `M ${startX} ${startY} L ${startX} ${archY} L ${endX} ${archY} L ${endX} ${endY}`,
          midX,
          midY: archY,
          childAnchorX: gapDropX,
          childAnchorY: right.y + right.height * 0.5,
          isBypass: true,
        });
      }
    }
  }

  const spouseEdgeByPair = new Map(
    spouseEdges.map((e) => [[e.aId, e.bId].sort().join('::'), e])
  );

  // Build Parent -> Child Orthogonal Stepped Edges
  const parentChildEdges: ParentChildEdge[] = [];
  const memberIdSet = new Set(members.map((m) => m.id));

  for (const childNode of nodes) {
    const validParents = childNode.member.parentIds.filter((pid) => memberIdSet.has(pid));
    if (validParents.length === 0) continue;

    const childTopX = childNode.x + childNode.width / 2;
    const childTopY = childNode.y;

    if (validParents.length === 2) {
      const pairKey = [...validParents].sort().join('::');
      const spEdge = spouseEdgeByPair.get(pairKey);
      if (spEdge) {
        if (!spEdge.isBypass) {
          const startX = spEdge.childAnchorX;
          const startY = spEdge.childAnchorY;
          const busY = childTopY - V_GAP * 0.44;
          const path = `M ${startX} ${startY} L ${startX} ${busY} L ${childTopX} ${busY} L ${childTopX} ${childTopY}`;
          parentChildEdges.push({
            id: `pc_${pairKey}_${childNode.member.id}`,
            parentIds: validParents,
            childId: childNode.member.id,
            path,
          });
          continue;
        }

        // Bypass partnership: route from top arch down through gapDropX to child
        const gapX = spEdge.childAnchorX;
        const archY = spEdge.midY;
        const busY = childTopY - V_GAP * 0.36;
        const path = `M ${gapX} ${archY} L ${gapX} ${busY} L ${childTopX} ${busY} L ${childTopX} ${childTopY}`;
        parentChildEdges.push({
          id: `pc_${pairKey}_${childNode.member.id}`,
          parentIds: validParents,
          childId: childNode.member.id,
          path,
        });
        continue;
      }
    }

    validParents.forEach((pid, index) => {
      const pNode = nodeMap[pid];
      if (!pNode) return;
      const startX = pNode.x + pNode.width / 2;
      const startY = pNode.y + pNode.height;
      const busY = childTopY - V_GAP * (0.42 + index * 0.06);
      const path = `M ${startX} ${startY} L ${startX} ${busY} L ${childTopX} ${busY} L ${childTopX} ${childTopY}`;
      parentChildEdges.push({
        id: `pc_${pid}_${childNode.member.id}`,
        parentIds: [pid],
        childId: childNode.member.id,
        path,
      });
    });
  }

  // Build Sibling-only Edges
  const siblingEdges: SiblingEdge[] = [];
  const seenSibPairs = new Set<string>();
  for (const node of nodes) {
    for (const sibId of node.member.siblingIds) {
      const other = nodeMap[sibId];
      if (!other) continue;
      const pairKey = [node.member.id, sibId].sort().join('::');
      if (seenSibPairs.has(pairKey)) continue;
      seenSibPairs.add(pairKey);

      const sharesParent = node.member.parentIds.some((pid) =>
        other.member.parentIds.includes(pid)
      );
      if (sharesParent) continue;

      const left = node.x <= other.x ? node : other;
      const right = node.x <= other.x ? other : node;
      const x1 = left.x + left.width / 2;
      const y1 = left.y;
      const x2 = right.x + right.width / 2;
      const y2 = right.y;
      const archY = Math.min(y1, y2) - 18;
      const path = `M ${x1} ${y1} L ${x1} ${archY} L ${x2} ${archY} L ${x2} ${y2}`;
      siblingEdges.push({
        id: `sib_${pairKey}`,
        aId: left.member.id,
        bId: right.member.id,
        path,
      });
    }
  }

  return {
    nodes,
    nodeMap,
    spouseEdges,
    parentChildEdges,
    siblingEdges,
    width: Math.max(620, maxX + CANVAS_PADDING),
    height: Math.max(440, maxY + CANVAS_PADDING + 40),
    generationCount: maxGen + 1,
  };
}
