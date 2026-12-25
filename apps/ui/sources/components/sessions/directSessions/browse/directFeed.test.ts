import { describe, expect, it } from 'vitest';
import { mergeFeed, hostBadge } from './mergeFeed';

describe('Direct sidebar history', () => {
    it('keeps identical thread ids distinct across machines, providers and accounts', () => {
        const pages = ['desktop/codex/user', 'server/codex/user', 'desktop/claude/default', 'desktop/codex/work']
            .map((scope, i) => ({scope, candidates: [{remoteSessionId: '1', updatedAtMs: i}]}));
        expect(mergeFeed(pages).map(row => row.scope)).toEqual(pages.map(p => p.scope).reverse());
    });
    it('merges overlapping pages, retaining latest metadata', () => {
        const latest = {remoteSessionId: 'a', updatedAtMs: 10, title: 'Updated'};
        const pages = [{scope: 'a', candidates: [latest, {remoteSessionId: 'b', updatedAtMs: 2}]},
            {scope: 'a', candidates: [{remoteSessionId: 'a', updatedAtMs: 1}]}];
        expect(mergeFeed(pages).map(r => r.candidate)).toEqual([latest, pages[0].candidates[1]]);
    });
});

it('labels machine roles without combining machines with similar names', () => {
    expect(hostBadge('user-desktop').label).toBe('UD');
    expect(hostBadge('User Laptop').label).toBe('UL');
    expect(hostBadge('user-server.local').label).toBe('US');
    expect(hostBadge('node').label).toBe('NO');
});
