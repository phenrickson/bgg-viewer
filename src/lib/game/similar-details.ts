/**
 * Similar games arrive from the server as IDs and similarities. Their names, years and
 * ratings come from the catalog already in the browser, so they match the rest of the site.
 */
import type { SimilarGame, SimilarProfile, SimilarRef } from './similar-profiles';

/** One catalog row, as `similarDetailsSql` selects it. */
export interface SimilarDetailRow {
	game_id: number;
	name: string;
	year_published: number | null;
	average_rating: number | null;
}

/** The warehouse's neighbour rows, best first. `similarity` runs from 0 (no relation) to 1. */
export function toSimilarRefs(
	rows: { game_id: number; distance: number }[] | undefined
): SimilarRef[] {
	return (rows ?? []).map((r) => ({ id: r.game_id, similarity: 1 - r.distance }));
}

/** One query for every list, so switching lists needs no other. Null when all are empty. */
export function similarDetailsSql(lists: Record<SimilarProfile, SimilarRef[]>): string | null {
	const ids = new Set(Object.values(lists).flatMap((refs) => refs.map((r) => Math.trunc(r.id))));
	if (ids.size === 0) return null;
	return `SELECT game_id, name, year_published, average_rating
		FROM catalog WHERE game_id IN (${[...ids].join(', ')})`;
}

/** The list in its own order. A game the catalog doesn't have is left out. */
export function joinSimilar(refs: SimilarRef[], rows: SimilarDetailRow[]): SimilarGame[] {
	const byId = new Map(rows.map((r) => [r.game_id, r]));
	return refs.flatMap((ref) => {
		const r = byId.get(ref.id);
		return r ? [{ ...ref, name: r.name, year: r.year_published, average: r.average_rating }] : [];
	});
}
