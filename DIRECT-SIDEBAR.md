# Direct session library

This fork starts from Happier server-v0.2.29. The goal is one place to find work started in a terminal, a desktop client or Happier. You can keep launching agents the way you do today.

## Turning unified history on or off

Go to **Settings → Session → Session list organization → Unified Direct history**. The switch is on by default when Direct sessions are available. Each device remembers its own choice.

Turn it off to show linked sessions and stop automatic discovery and refresh in the Direct tab. **Browse provider sessions** still works. Changing this setting keeps your existing links and session history.

## Using the library

1. Pair a machine and start its Happier daemon. Select **Direct** in the session list.
2. The library asks each online machine for its supported provider histories. Each row shows the provider, activity or age, project folder and machine. Results are sorted by the provider's update timestamp. The **All** filter includes every online machine. Choose a host pill to show only one. For example, user-desktop, user-laptop and user-server appear as UD, UL and US. The filter uses machine IDs even when initials collide. Pair each machine separately.
3. Search by title, folder or session ID where the provider supports it. **Load more sessions** fetches another page per source. **Refresh** restarts the listing. While the unfiltered view is open, it checks the first page every minute.
4. Select a row to link it through Happier’s existing Direct flow. This does not take control. **Linked Sessions** shows previously linked work, including retained entries when a machine is offline. **Available sessions** switches back. **Browse provider sessions** still opens the original single-source browser.

Codex, Claude Code, OpenCode and Pi expose browsable histories in this release. Support depends on the installed daemon and provider. Qwen Code sessions launched through Happier are still available through Happier’s managed session list. Generic ChatGPT cloud conversations are outside the scope of the local provider readers.

Discovery requests metadata through the signed-in machine connection. It does not bulk-link, import, delete or resume conversations. Titles and paths can reveal private information. Standard Happier data handling applies once you open, take over or import a session. Background refresh keeps older pages in view, so use Refresh to reconcile removed sessions.

## Building the web client

Use the upstream workspace prerequisites. From the repository root install dependencies with `yarn install --frozen-lockfile` and run `yarn -s ensure:workspace:built`. From `apps/ui` run `yarn -s typecheck` and `yarn -s expo export --platform web --output-dir dist`. Serve the exported static files through your trusted Happier web origin. Native clients require a separate build.

## Next features to evaluate

Inspired by [Agent History](https://github.com/LinnkLabs/AgentHistory), prioritize a local search index with message-level results, origin labels for CLI and desktop sessions, and a board with manual status overrides. Keep searchable history scoped by machine and account. Make retention explicit.

- **Attention and review.** Combine pending approvals, questions, failed checks and unreviewed results. Link to the exact session and evidence. Avoid inferring approval or completion from file timestamps.
- **Projects and conversation trees.** Group by verified repository and parent thread IDs. Preserve independent sessions with identical titles. Offer optional project labels and a flat view.
- **Handoffs.** Let the user select excerpts, changed files and remaining checks for a new session, with an explicit preview before forwarding.
- **Shared board.** Link tasks to sessions, assign a reviewer, record dependencies, and warn when agents intend to write the same files. Require explicit approval for destructive operations.
- **External jobs.** Accept bounded status reports from independently managed workflows. Keep document processing and file classification in their own workers. A review request must not itself grant filesystem access.

These are design directions. This fork does not change the scheduling, permissions, credential storage or execution model of Happier.
