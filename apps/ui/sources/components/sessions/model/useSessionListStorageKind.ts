import { useCallback, useState } from 'react';
import { useFeatureDecision } from '@/hooks/server/useFeatureDecision';
import { useLocalSetting, useLocalSettingMutable } from '@/sync/domains/state/storage';
import type { SessionListStorageFilter, SessionStorageKind } from '@/sync/domains/session/sessionStorageKind';

export function useSessionListStorageKind(): Readonly<{
    directSessionsEnabled: boolean;
    showDirectFeed: boolean;
    toggleLinked: (() => void) | undefined;
    storageKind: SessionStorageKind;
    storageFilter: SessionListStorageFilter;
    setStorageKind: (storageKind: SessionStorageKind) => void;
}> {
    const directSessionsDecision = useFeatureDecision('sessions.direct');
    const directSessionsEnabled = directSessionsDecision?.state === 'enabled';
    const [sessionsListStorageTab, setSessionsListStorageTab] = useLocalSettingMutable('sessionsListStorageTab');
    const storageKind = directSessionsEnabled && sessionsListStorageTab === 'direct' ? 'direct' : 'persisted';

    const unifiedHistory = useLocalSetting('sessionsListUnifiedDirectHistory');
    const canBrowseHistory = storageKind === 'direct' && unifiedHistory;
    const [showLinked, setShowLinked] = useState(false);
    const toggleLinked = useCallback(() => setShowLinked(previous => !previous), []);
    if (!unifiedHistory && showLinked) setShowLinked(false);

    return {
        directSessionsEnabled,
        showDirectFeed: canBrowseHistory && !showLinked,
        toggleLinked: canBrowseHistory ? toggleLinked : undefined,
        storageKind,
        storageFilter: directSessionsEnabled ? storageKind : 'persistedWithRetained',
        setStorageKind: setSessionsListStorageTab,
    };
}
