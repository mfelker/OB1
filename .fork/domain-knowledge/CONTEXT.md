# Open Brain fork: domain context

The canonical vocabulary for the owner's Open Brain fork (`mfelker/OB1`), maintained by `/speckit-grill-with-docs`. Upstream owns `docs/`, so this glossary lives in the fork-only `.fork/` tree.

## Canonical terms

- **Thought**: One row in the core `thoughts` table: a piece of text with its embedding and metadata, found through the brain's semantic search.
- **Attachment**: One stored file (a PDF or a photo) recorded against exactly one parent thought, with its file facts and processing state. _Avoid_: document, upload, asset.
- **Parent thought**: The thought an attachment belongs to: an existing thought, or a note saved when the attachment was started with note text. _Avoid_: owner thought, host thought.
- **Derived thought**: An ordinary thought created from an attachment (a PDF passage or a photo caption) and owned by exactly that one attachment. _Avoid_: chunk thought, child thought.
- **Source line**: The first line of a derived thought's text, naming the file, its page range or "photo", and the attachment id. _Avoid_: header, citation.
- **Spec worktree**: The git worktree on a feature's spec branch where its spec-kit work (`/speckit-*` commands, spec, plan and tasks) runs, and where its active feature is held. _Avoid_: spec checkout, planning tree.
- **Code worktree**: The separate git worktree, created only for upstream and staged lane features, that holds the feature's code branch cut from `upstream/main` or the PR head; every task path is rooted at it. _Avoid_: impl worktree, contribution checkout.
- **Spec number reservation**: A commit on fork `main` containing only a new feature's placeholder spec folder. It claims that spec number for the feature for good, and numbers are never reused. _Avoid_: number lock, number claim.
- **Active feature**: The one spec-kit feature a checkout is working on, recorded in that checkout's own `.specify/feature.json`. While set, it holds the checkout against starting another feature, until it is explicitly released or landed. _Avoid_: current spec, pinned feature.
- **Feature status**: The value on a spec's `**Status**` line: `Draft`, `Spec landed — awaiting fork PR`, `Landed <date> via <merge or fork PR>` or `Abandoned <date>`. Only the fork's feature tools write it. It records history and never decides whether a checkout is held. _Avoid_: Implemented, Complete.
- **Frozen import**: Third-party files brought into a feature byte-for-byte and kept identical to the imported bytes for the feature's life, enforced by a byte check rather than by test-list rows. Distinct from `BASELINE`, the TDD test-list state for a characterization test that is green against untouched code. _Avoid_: BASELINE (for files), vendored copy.

## Domain boundaries

- Attachments and derived thoughts extend the core `thoughts` contract without changing it: a derived thought is a normal thought that the core search finds unchanged.
- An attachment owns its derived thoughts; removing the attachment removes them and never touches its parent thought or any thought it did not create. The one exception is a note created when the attachment was started: it goes with that attachment if the attachment never succeeded (refused, or expired without an upload) and no other attachment points to the note.

## Related documents

- [Spec 007: thought attachments](../../specs/007-thought-attachments/spec.md): the feature that introduces these terms.
- [Spec 010: safe parallel sessions](../../specs/010-parallel-sessions/spec.md): the feature that introduces spec number reservation, active-feature holds and feature status.
- [Spec 015: retrieval benchmark](../../specs/015-retrieval-benchmark/spec.md): the feature that introduces the frozen import.
