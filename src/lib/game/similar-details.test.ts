import { describe, it, expect } from 'vitest';
import { emptySimilarByProfile } from './similar-profiles';
import { joinSimilar, similarDetailsSql, toSimilarRefs } from './similar-details';

const row = (
	game_id: number,
	name: string,
	year_published: number | null = 2020,
	average_rating: number | null = 7.5
) => ({ game_id, name, year_published, average_rating });

describe('toSimilarRefs', () => {
	it('keeps order and turns distance into similarity', () => {
		expect(
			toSimilarRefs([
				{ game_id: 2, distance: 0.25 },
				{ game_id: 1, distance: 0.5 }
			])
		).toEqual([
			{ id: 2, similarity: 0.75 },
			{ id: 1, similarity: 0.5 }
		]);
	});

	it('reads a missing list as empty', () => {
		expect(toSimilarRefs(undefined)).toEqual([]);
	});
});

describe('similarDetailsSql', () => {
	it('asks for each game once across the lists', () => {
		const sql = similarDetailsSql({
			similar: [
				{ id: 1, similarity: 0.9 },
				{ id: 2, similarity: 0.8 }
			],
			recommender: [{ id: 2, similarity: 0.8 }],
			sicko: []
		});
		expect(sql).toContain('game_id IN (1, 2)');
	});

	it('is null when every list is empty', () => {
		expect(similarDetailsSql(emptySimilarByProfile())).toBeNull();
	});
});

describe('joinSimilar', () => {
	it('follows the list order, not the row order', () => {
		const refs = [
			{ id: 2, similarity: 0.9 },
			{ id: 1, similarity: 0.8 }
		];
		expect(joinSimilar(refs, [row(1, 'A'), row(2, 'B')])).toEqual([
			{ id: 2, similarity: 0.9, name: 'B', year: 2020, average: 7.5 },
			{ id: 1, similarity: 0.8, name: 'A', year: 2020, average: 7.5 }
		]);
	});

	it('leaves out a game the catalog does not have', () => {
		const refs = [
			{ id: 1, similarity: 0.9 },
			{ id: 9, similarity: 0.8 }
		];
		expect(joinSimilar(refs, [row(1, 'A')]).map((g) => g.id)).toEqual([1]);
	});

	it('keeps a missing year and rating as null', () => {
		const [g] = joinSimilar([{ id: 1, similarity: 0.9 }], [row(1, 'A', null, null)]);
		expect(g).toMatchObject({ year: null, average: null });
	});
});
