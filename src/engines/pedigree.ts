import type { Cat } from '../types/models';

export interface PedigreeNode {
  catId: string;
  name: string;
  emsCode: string;
  sex: 'male' | 'female';
  birthDate?: string;
  sire?: PedigreeNode | null;
  dam?: PedigreeNode | null;
}

export type RelationshipFlag =
  | 'parent_child'
  | 'full_sibling'
  | 'half_sibling'
  | 'grandparent_grandchild';

export interface CommonAncestorContribution {
  catId: string;
  name: string;
  emsCode: string;
  contribution: number;
}

export interface CoiAnalysis {
  coi: number;
  avk: number;
  commonAncestors: CommonAncestorContribution[];
  relationshipFlags: RelationshipFlag[];
}

export function buildPedigreeTree(
  catId: string,
  catsById: Record<string, Cat>,
  maxDepth = 4,
  visited: Set<string> = new Set()
): PedigreeNode | null {
  if (maxDepth <= 0 || visited.has(catId)) return null;
  const cat = catsById[catId];
  if (!cat) return null;

  const nextVisited = new Set(visited);
  nextVisited.add(catId);

  return {
    catId: cat.id,
    name: cat.name,
    emsCode: cat.emsCode,
    sex: cat.sex,
    birthDate: cat.birthDate,
    sire: cat.sireId ? buildPedigreeTree(cat.sireId, catsById, maxDepth - 1, nextVisited) : null,
    dam: cat.damId ? buildPedigreeTree(cat.damId, catsById, maxDepth - 1, nextVisited) : null,
  };
}

/**
 * Returns a map from ancestorId -> list of simple paths (array of catIds from rootId to ancestorId inclusive).
 * Prevents cycles and limits depth to avoid exponential blowup.
 */
function collectAncestorPaths(
  rootId: string,
  catsById: Record<string, Cat>,
  maxDepth: number
): Map<string, string[][]> {
  const result = new Map<string, string[][]>();

  function dfs(currentId: string, path: string[], depth: number) {
    if (!catsById[currentId]) return;
    const list = result.get(currentId);
    if (list) list.push(path);
    else result.set(currentId, [path]);

    if (depth >= maxDepth) return;
    const cat = catsById[currentId];
    if (cat.sireId && !path.includes(cat.sireId)) {
      dfs(cat.sireId, [...path, cat.sireId], depth + 1);
    }
    if (cat.damId && !path.includes(cat.damId)) {
      dfs(cat.damId, [...path, cat.damId], depth + 1);
    }
  }

  dfs(rootId, [rootId], 0);
  return result;
}

/**
 * Compute Wright's coefficient of inbreeding between a sire and dam:
 * F = sum over all pairs of paths (sire->A, dam->A) sharing no node other than A
 * of (1/2)^(n1 + n2 + 1) * (1 + F_A), where n1, n2 are step counts from sire/dam to A.
 */
function computePairCoiInternal(
  sireId: string,
  damId: string,
  catsById: Record<string, Cat>,
  maxDepth: number,
  memo: Map<string, number>,
  activeStack: Set<string>
): { coi: number; contributions: Map<string, number> } {
  const contributions = new Map<string, number>();
  if (!sireId || !damId || !catsById[sireId] || !catsById[damId]) {
    return { coi: 0, contributions };
  }

  const sirePaths = collectAncestorPaths(sireId, catsById, maxDepth);
  const damPaths = collectAncestorPaths(damId, catsById, maxDepth);

  let total = 0;

  for (const [ancestorId, sPaths] of sirePaths.entries()) {
    const dPaths = damPaths.get(ancestorId);
    if (!dPaths) continue;

    // Ancestor inbreeding coefficient F_A (memoized with cycle protection)
    const fA = computeCatCoiMemo(ancestorId, catsById, maxDepth, memo, activeStack);

    for (const sp of sPaths) {
      const sSet = new Set(sp.slice(0, -1)); // exclude ancestor endpoint A
      for (const dp of dPaths) {
        // Check that paths share no node other than A (the last element of both sp and dp)
        let overlaps = false;
        for (let i = 0; i < dp.length - 1; i++) {
          if (sSet.has(dp[i])) {
            overlaps = true;
            break;
          }
        }
        if (overlaps) continue;

        const n1 = sp.length - 1;
        const n2 = dp.length - 1;
        const term = Math.pow(0.5, n1 + n2 + 1) * (1 + fA);
        total += term;
        contributions.set(ancestorId, (contributions.get(ancestorId) ?? 0) + term);
      }
    }
  }

  return { coi: total, contributions };
}

function computeCatCoiMemo(
  catId: string,
  catsById: Record<string, Cat>,
  maxDepth: number,
  memo: Map<string, number>,
  activeStack: Set<string>
): number {
  if (memo.has(catId)) return memo.get(catId)!;
  if (activeStack.has(catId)) return 0; // cycle guard

  const cat = catsById[catId];
  if (!cat || !cat.sireId || !cat.damId) {
    memo.set(catId, 0);
    return 0;
  }

  activeStack.add(catId);
  const { coi } = computePairCoiInternal(cat.sireId, cat.damId, catsById, maxDepth, memo, activeStack);
  activeStack.delete(catId);
  memo.set(catId, coi);
  return coi;
}

export function calculateCatCOI(
  catId: string,
  catsById: Record<string, Cat>,
  maxDepth = 6
): number {
  return computeCatCoiMemo(catId, catsById, maxDepth, new Map(), new Set());
}

/**
 * Calculates Ancestor Loss Coefficient (AVK) over known ancestor slots across `generations`
 * (for a hypothetical offspring of sireId + damId).
 * AVK = unique known ancestors / total known ancestor slots (1.0 = zero duplicate ancestors).
 */
export function calculatePairingAVK(
  sireId: string,
  damId: string,
  catsById: Record<string, Cat>,
  generations = 5
): number {
  const uniqueIds = new Set<string>();
  let totalKnownSlots = 0;

  function traverse(catId: string | undefined, level: number, visitedOnPath: Set<string>) {
    if (!catId || level > generations || visitedOnPath.has(catId)) return;
    const cat = catsById[catId];
    if (!cat) return;

    totalKnownSlots += 1;
    uniqueIds.add(catId);

    const next = new Set(visitedOnPath);
    next.add(catId);
    if (level < generations) {
      traverse(cat.sireId, level + 1, next);
      traverse(cat.damId, level + 1, next);
    }
  }

  traverse(sireId, 1, new Set());
  traverse(damId, 1, new Set());

  if (totalKnownSlots === 0) return 1;
  return uniqueIds.size / totalKnownSlots;
}

function detectRelationshipFlags(
  sireId: string,
  damId: string,
  catsById: Record<string, Cat>
): RelationshipFlag[] {
  const flags: RelationshipFlag[] = [];
  const sire = catsById[sireId];
  const dam = catsById[damId];
  if (!sire || !dam) return flags;

  // Parent - child
  if (sire.sireId === dam.id || sire.damId === dam.id || dam.sireId === sire.id || dam.damId === sire.id) {
    flags.push('parent_child');
  }

  // Full / half sibling
  const sameSire = Boolean(sire.sireId && dam.sireId && sire.sireId === dam.sireId);
  const sameDam = Boolean(sire.damId && dam.damId && sire.damId === dam.damId);
  if (sameSire && sameDam) {
    flags.push('full_sibling');
  } else if (sameSire || sameDam) {
    flags.push('half_sibling');
  }

  // Grandparent - grandchild
  const sireParents = [sire.sireId, sire.damId].filter(Boolean) as string[];
  const damParents = [dam.sireId, dam.damId].filter(Boolean) as string[];
  const damIsSireGrandparent = sireParents.some((p) => {
    const pc = catsById[p];
    return pc && (pc.sireId === dam.id || pc.damId === dam.id);
  });
  const sireIsDamGrandparent = damParents.some((p) => {
    const pc = catsById[p];
    return pc && (pc.sireId === sire.id || pc.damId === sire.id);
  });
  if (damIsSireGrandparent || sireIsDamGrandparent) {
    flags.push('grandparent_grandchild');
  }

  return flags;
}

export function calculatePairingCOI(
  sireId: string,
  damId: string,
  catsById: Record<string, Cat>,
  maxDepth = 6
): CoiAnalysis {
  const { coi, contributions } = computePairCoiInternal(
    sireId,
    damId,
    catsById,
    maxDepth,
    new Map(),
    new Set()
  );

  const commonAncestors: CommonAncestorContribution[] = Array.from(contributions.entries())
    .map(([ancestorId, contribution]) => ({
      catId: ancestorId,
      name: catsById[ancestorId]?.name ?? ancestorId,
      emsCode: catsById[ancestorId]?.emsCode ?? '',
      contribution,
    }))
    .sort((a, b) => b.contribution - a.contribution);

  return {
    coi,
    avk: calculatePairingAVK(sireId, damId, catsById, Math.min(5, maxDepth)),
    commonAncestors,
    relationshipFlags: detectRelationshipFlags(sireId, damId, catsById),
  };
}

export function calculateCatAVK(
  catId: string,
  catsById: Record<string, Cat>,
  generations = 5
): number {
  const cat = catsById[catId];
  if (!cat || (!cat.sireId && !cat.damId)) return 1;
  return calculatePairingAVK(cat.sireId ?? '', cat.damId ?? '', catsById, generations);
}
