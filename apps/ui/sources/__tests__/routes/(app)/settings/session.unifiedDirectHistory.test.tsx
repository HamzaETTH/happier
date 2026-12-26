import * as React from 'react';
import { act } from 'react-test-renderer';
import { afterEach, describe, expect, it } from 'vitest';

import { renderSettingsView, standardCleanup } from '@/dev/testkit';
import {
    installSessionSettingsEntryModuleMocks,
    resetSessionSettingsEntryState,
    sessionSettingsEntryState,
} from './sessionSettingsEntryTestHelpers';

installSessionSettingsEntryModuleMocks();

afterEach(() => {
    standardCleanup();
    resetSessionSettingsEntryState();
});

describe('Unified Direct history preference', () => {
    it('lets this device turn discovery off and back on', async () => {
        sessionSettingsEntryState.options.featureEnabled = id => id === 'sessions.direct';
        sessionSettingsEntryState.settingsState.sessionsListUnifiedDirectHistory = true;
        const { default: SessionSettingsScreen } = await import('@/app/(app)/settings/session');
        const screen = await renderSettingsView(<SessionSettingsScreen />);
        const toggle = screen.findRowByTitle('directSessions.unifiedHistory')!.props.rightElement;
        expect(toggle.props.value).toBe(true);
        await act(async () => { toggle.props.onValueChange(false); });
        expect(sessionSettingsEntryState.settingsState.sessionsListUnifiedDirectHistory).toBe(false);
        await act(async () => { toggle.props.onValueChange(true); });
        expect(sessionSettingsEntryState.settingsState.sessionsListUnifiedDirectHistory).toBe(true);
    });

    it('omits the preference when Direct sessions are unavailable', async () => {
        const { default: SessionSettingsScreen } = await import('@/app/(app)/settings/session');
        const screen = await renderSettingsView(<SessionSettingsScreen />);
        expect(screen.findRowByTitle('directSessions.unifiedHistory')).toBeFalsy();
    });
});
