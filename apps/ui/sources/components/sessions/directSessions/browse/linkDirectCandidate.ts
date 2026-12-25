import type { DirectSessionsProviderId, DirectSessionsSource } from '@happier-dev/protocol';
import { machineDirectSessionLinkEnsure } from '@/sync/ops/machineDirectSessions';
import { readDirectBrowseCandidatePath } from './buildDirectBrowseCandidatePresentation';
import { resolveDirectBrowseLinkEnsureRequestExtras } from './resolveDirectBrowseSourceOptions';
import { shouldUseCandidateSource } from './shouldUseCandidateSource';
import type { DirectBrowseCandidate } from './useDirectBrowseCandidates';

export async function linkDirectCandidate(
    machineId: string,
    providerId: DirectSessionsProviderId,
    selectedSource: DirectSessionsSource,
    candidate: DirectBrowseCandidate,
    serverId?: string | null,
) {
    const linkEnsureExtras = resolveDirectBrowseLinkEnsureRequestExtras({
        providerId,
        source: selectedSource,
        candidate,
    });
    const candidateSource = linkEnsureExtras.source && typeof linkEnsureExtras.source === 'object'
        ? (linkEnsureExtras.source as DirectSessionsSource)
        : undefined;
    const effectiveSource: DirectSessionsSource = candidateSource && shouldUseCandidateSource(selectedSource, candidateSource)
        ? candidateSource
        : selectedSource;
    const request = {
        machineId,
        providerId,
        remoteSessionId: candidate.remoteSessionId,
        ...(candidate.title ? { titleHint: candidate.title } : {}),
        ...(candidate.createdAtMs !== undefined ? { sourceCreatedAtMs: candidate.createdAtMs } : {}),
        sourceUpdatedAtMs: candidate.updatedAtMs,
        ...(readDirectBrowseCandidatePath(candidate.details) ? { directoryHint: readDirectBrowseCandidatePath(candidate.details)! } : {}),
        ...linkEnsureExtras,
        source: effectiveSource,
    };
    const result = serverId
        ? await machineDirectSessionLinkEnsure(request, { serverId })
        : await machineDirectSessionLinkEnsure(request);
    return result;
}
