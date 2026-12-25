import type { DirectBrowseCandidate } from './useDirectBrowseCandidates';

export type FeedPage = Readonly<{ scope: string; candidates: readonly DirectBrowseCandidate[] }>;
export type FeedRow = Readonly<{ key: string; scope: string; candidate: DirectBrowseCandidate }>;

export function mergeFeed(pages: readonly FeedPage[]): FeedRow[] {
    const rows = new Map<string, FeedRow>();
    for (const { scope, candidates } of pages) {
        for (const candidate of candidates) {
            const key = JSON.stringify([scope, candidate.remoteSessionId]);
            const previous = rows.get(key);
            if (!previous || previous.candidate.updatedAtMs <= candidate.updatedAtMs) {
                rows.set(key, { scope, candidate, key });
            }
        }
    }
    return Array.from(rows.values()).sort((a, b) =>
        b.candidate.updatedAtMs - a.candidate.updatedAtMs || a.key.localeCompare(b.key));
}

export function hostBadge(host: string) {
    const name = host.toUpperCase().split('.')[0];
    const words = name.split(/[^A-Z0-9]+/).filter(Boolean);
    const role = words.at(-1);
    const label = words.length > 1 ? words[0][0] + words[words.length - 1][0] : name.slice(0, 2);
    const color = role === 'SERVER' ? 'purple' : role === 'LAPTOP' ? 'green' : role === 'DESKTOP' ? 'blue' : 'indigo';
    return { label: label || '?', color } as const;
}
