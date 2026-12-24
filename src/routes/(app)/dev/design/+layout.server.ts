import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

/**
 * Design prototypes for Explore, a shelves page, and designer/publisher pages: live, on the
 * real catalog, to be looked at before anything is built. Never reachable outside `pnpm dev`,
 * like `/dev/components`.
 */
export const load: LayoutServerLoad = () => {
	if (!dev) error(404);
};
