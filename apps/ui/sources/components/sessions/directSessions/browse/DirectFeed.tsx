import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { getAgentCore } from '@/agents/catalog/catalog';
import { FlashList } from '@/components/ui/lists/flashListCompat/FlashListCompat';
import { Item } from '@/components/ui/lists/Item';
import { Text, TextInput } from '@/components/ui/text/Text';
import { useActiveServerSnapshot } from '@/hooks/server/useActiveServerSnapshot';
import { useNavigateToSession } from '@/hooks/session/useNavigateToSession';
import { Modal } from '@/modal';
import { useAllMachines } from '@/sync/domains/state/storage';
import { useProfile, useSettings } from '@/sync/store/hooks';
import { t } from '@/text';
import { formatShortRelativeTime } from '@/utils/time/formatShortRelativeTime';

import { buildDirectBrowseCandidateDisplayTitle, readDirectBrowseCandidatePath } from './buildDirectBrowseCandidatePresentation';
import { hostBadge, mergeFeed, type FeedRow } from './mergeFeed';
import { linkDirectCandidate } from './linkDirectCandidate';
import { listDirectBrowseProviderIds, resolveDirectBrowseSourceOptions } from './resolveDirectBrowseSourceOptions';
import { useDirectBrowseCandidates } from './useDirectBrowseCandidates';

const styles = StyleSheet.create(theme => ({
    pane: { flex: 1, minHeight: 0 },
    tools: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 12, gap: 8, paddingVertical: 4 },
    input: { flex: 1, minWidth: 0, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8,
        backgroundColor: theme.colors.surface.inset, color: theme.colors.text.primary, fontSize: 14 },
    action: { color: theme.colors.text.primary, paddingVertical: 12, fontSize: 13 },
    note: { color: theme.colors.text.secondary, padding: 16, fontSize: 13 },
    hosts: { flexGrow: 0, flexShrink: 0 },
    hostList: { paddingHorizontal: 12, gap: 6, paddingBottom: 6 },
    chip: { paddingHorizontal: 12, minHeight: 40, justifyContent: 'center', borderRadius: 20, borderWidth: 1 },
    badge: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2 },
    label: { fontSize: 12, fontWeight: '600', color: theme.colors.text.primary },
    footer: { paddingBottom: 80 },
}));

function useSources() {
    const machines = useAllMachines();
    const profile = useProfile();
    const settings = useSettings();
    const { serverId } = useActiveServerSnapshot();
    return React.useMemo(() => machines.filter(m => m.active).flatMap(machine =>
        listDirectBrowseProviderIds().flatMap(providerId =>
            resolveDirectBrowseSourceOptions({ providerId, profile, settings }).map(option => ({
                scope: JSON.stringify([serverId, machine.id, providerId, option.key, option.source]),
                serverId, machineId: machine.id, providerId, source: option.source,
                provider: t(getAgentCore(providerId).displayNameKey), account: option.detail,
                badge: hostBadge(machine.metadata?.host || machine.metadata?.displayName || machine.id),
                machine: machine.metadata?.displayName || machine.metadata?.host || machine.id,
            })))),
    [machines, serverId, profile, settings]);
}

type Source = ReturnType<typeof useSources>[number];
type Page = Pick<ReturnType<typeof useDirectBrowseCandidates>, 'candidates' | 'loading' | 'loadingMore' | 'error' | 'loadMore' | 'nextCursor'>;

// One controller per source, never one per row. A scope change remounts the controller.
function SourcePage({ source, searchTerm, publish }: {
    source: Source;
    searchTerm: string;
    publish: (scope: string, value: Page) => void;
}) {
    const stable = React.useRef(source).current;
    const { candidates, loading, loadingMore, error, loadMore, nextCursor } =
        useDirectBrowseCandidates({ ...stable, searchTerm, refreshHead: true });
    React.useEffect(() => {
        publish(stable.scope, { candidates, loading, loadingMore, error, loadMore, nextCursor });
    }, [stable, candidates, loading, loadingMore, error, loadMore, nextCursor, publish]);
    return null;
}

const rowKey = (item: FeedRow) => item.key;

function Results({ sources, search }: { sources: Source[]; search: string }) {
    const { theme } = useUnistyles();
    const [pages, setPages] = React.useState<Record<string, Page>>({});
    const publish = React.useCallback((scope: string, page: Page) => {
        setPages(previous => ({ ...previous, [scope]: page }));
    }, []);
    const byScope = React.useMemo(() => new Map(sources.map(s => [s.scope, s])), [sources]);
    const rows = React.useMemo(() => mergeFeed(Object.entries(pages).map(([scope, p]) => ({
        scope, candidates: p.candidates,
    }))), [pages]);
    const navigate = useNavigateToSession();
    const opening = React.useRef(false);
    const mounted = React.useRef(true);
    React.useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);
    const open = React.useCallback(async (row: FeedRow) => {
        const s = byScope.get(row.scope);
        if (!s || opening.current) return;
        opening.current = true;
        try {
            const result = await linkDirectCandidate(s.machineId, s.providerId, s.source, row.candidate, s.serverId);
            if (!mounted.current) return;
            if (result.ok) await navigate(result.sessionId);
            else Modal.alert(t('common.error'), result.error);
        } catch {
            if (mounted.current) Modal.alert(t('common.error'), t('directSessions.browseLinkFailed'));
        } finally {
            opening.current = false;
        }
    }, [byScope, navigate]);
    const renderRow = React.useCallback(({ item }: { item: FeedRow }) => {
        const s = byScope.get(item.scope);
        if (!s) return null;
        const c = item.candidate;
        const project = readDirectBrowseCandidatePath(c.details)?.split(/[\\/]/).filter(Boolean).at(-1);
        const time = c.activity === 'running' ? t('directSessions.browseActivityRunningNow')
            : c.activity === 'active_recently' ? t('directSessions.browseActivityRecent')
            : c.updatedAtMs ? formatShortRelativeTime(c.updatedAtMs) : '';
        return <Item title={buildDirectBrowseCandidateDisplayTitle(c)}
            leftElement={<View style={[styles.badge, { borderColor: theme.colors.accent[s.badge.color] }]}>
                <Text accessibilityLabel={s.machine} style={styles.label}>{s.badge.label}</Text>
            </View>}
            subtitle={[s.provider, s.account, time, project, s.machine].filter(Boolean).join(' · ')}
            onPress={() => { void open(item); }} showChevron={false} />;
    }, [byScope, open, theme]);
    const pending = sources.some(s => !pages[s.scope] || pages[s.scope].loading);
    const failures = sources.filter(s => pages[s.scope]?.error).map(s => s.provider + ' · ' + s.machine);
    const more = Object.values(pages).filter(p => p.nextCursor);
    const loadingMore = more.some(p => p.loadingMore);
    const loadMore = React.useCallback(() => {
        for (const page of Object.values(pages)) {
            if (page.nextCursor && !page.loadingMore && !page.error) void page.loadMore();
        }
    }, [pages]);
    return <View style={styles.pane}>
        {sources.map(s => <SourcePage key={s.scope} source={s} publish={publish} searchTerm={search} />)}
        <FlashList data={rows} keyExtractor={rowKey} renderItem={renderRow} estimatedItemSize={68}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={styles.note}>{!sources.length ? t('directSessions.browseNoMachines')
                : pending ? t('common.loading') : search ? t('directSessions.browseNoSearchResults')
                : t('directSessions.browseNoCandidates')}</Text>}
            ListFooterComponent={<View style={styles.footer}>
                {more.length > 0 && <Item title={loadingMore ? t('common.loading') : t('directSessions.browseLoadMore')}
                    onPress={loadMore} disabled={loadingMore} showChevron={false} />}
                {failures.length > 0 && <Text style={styles.note}>{t('directSessions.browseFailedToLoad')} {failures.join(', ')}</Text>}
            </View>} />
    </View>;
}

export function DirectFeed() {
    const { theme } = useUnistyles();
    const all = useSources();
    const hosts = Array.from(new Map(all.map(s => [s.machineId, s])).values());
    const [host, setHost] = React.useState<string | null>(null);
    const selected = hosts.some(s => s.machineId === host) ? host : null;
    const sources = selected ? all.filter(s => s.machineId === selected) : all;
    const [input, setInput] = React.useState('');
    const [search, setSearch] = React.useState('');
    const [revision, refresh] = React.useReducer(n => n + 1, 0);
    React.useEffect(() => {
        const timer = setTimeout(() => setSearch(input.trim()), 350);
        return () => clearTimeout(timer);
    }, [input]);
    const identity = JSON.stringify([sources.map(s => s.scope), search, revision]);
    return <View style={styles.pane}>
        <View style={styles.tools}>
            <TextInput style={styles.input} value={input} onChangeText={setInput} autoCorrect={false}
                accessibilityLabel={t('directSessions.browseSearchPlaceholder')}
                placeholder={t('directSessions.browseSearchPlaceholder')} placeholderTextColor={theme.colors.input.placeholder} />
            <Pressable accessibilityRole="button" onPress={refresh}>
                <Text style={styles.action}>{t('common.refresh')}</Text>
            </Pressable>
        </View>
        {hosts.length > 0 && <ScrollView horizontal style={styles.hosts} contentContainerStyle={styles.hostList}>
            {[null, ...hosts].map(s => {
                const id = s?.machineId ?? null;
                const active = selected === id;
                const accent = theme.colors.accent[s?.badge.color ?? 'blue'];
                const duplicate = s && hosts.some(other => other.machineId !== id && other.badge.label === s.badge.label);
                return <Pressable key={id ?? 'all'} testID={'direct-host-' + (id ?? 'all')}
                    accessibilityRole="button" accessibilityState={{ selected: active }}
                    accessibilityLabel={s?.machine ?? t('common.all')} onPress={() => setHost(id)}
                    style={[styles.chip, { borderColor: active ? accent : theme.colors.text.secondary,
                        backgroundColor: active ? theme.colors.surface.inset : 'transparent' }]}>
                    <Text style={styles.label}>{active ? '\u2713 ' : ''}{duplicate ? s.machine : s?.badge.label ?? t('common.all')}</Text>
                </Pressable>;
            })}
        </ScrollView>}
        <Results key={identity} sources={sources} search={search} />
    </View>;
}
