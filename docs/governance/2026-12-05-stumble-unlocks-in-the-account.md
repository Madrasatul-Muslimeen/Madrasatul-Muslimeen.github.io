# Stumble to Unlock: saving a student's unlocks in their account

**Status:** Rules published by the Owner (2 Jan 2027). Section 7 step 3 (the Stumble page saves to the account) is built: `app/js/stumble-account.js`, checked by `tools/i18n-verify/stumble-account-browser.mjs`.
**Written by:** the QR Lead, 5 Dec 2026, for the Architect's review and the Owner's publishing step.
**The Owner's decision (5 Dec 2026):** unlocks are saved *in the student's account*.

## 1. What the Owner will notice

Today a student's unlocked words live in one browser (`localStorage`). A new phone, a cleared browser or a second device starts again from nothing.
Once this is published and the Architect wires the page, the unlocks follow the student to any device they sign in on.
Until then nothing changes, and the device-only save keeps working either way (it stays the offline copy).

## 2. What is saved

The device state, unchanged in meaning (`app/js/stumble-model.js`):

```
{ clock, unlocked: { <termId>: { state, since } }, prompts: { <promptId>: { guess, right } } }
```

- `termId` is the permanent `t_<slug>`; `state` is one of `taught`, `fading`, `recognised`.
- `promptId` is the permanent `s<surah>-a<ayah>-w<pos>-p<n>`.
- Ids are permanent (I5): never reused, never renumbered, so a saved entry always means the same thing.

## 3. Shape: two collections, by document id only

| Collection | Document id | Holds | Cap |
|---|---|---|---|
| `stumbleTerms` | `{tenantId}__{personId}` | `clock`, `unlocked` map | 500 terms |
| `stumblePrompts` | `{tenantId}__{personId}__s{surah}` | `surah` (1 to 114), `prompts` map | 2000 prompts |

Both also carry `tenantId`, `personId`, `schemaVersion`, `createdAt`, `updatedAt`, `createdBy`, and **no other field** (`hasOnly`).

Why split prompts per surah: one student document can never outgrow Firestore's 1 MiB limit, and a long surah cannot crowd out another.
Today only surah 1 has lessons, so at launch a student has two documents.

Why not one document: unlocks are tiny and read on every page open; prompts are larger and only needed for the surah on screen.

## 4. Who may read and write: what the existing Rules already authorise

The deployed Rules already answer "who may record something for this person": `canRecordFor(tenantId, personId)`
= an owner/prime/platform administrator, **or** a teacher co-enrolled with that student, **or** the guardian of that child, **or** the person themself.
`personInTenant(tenantId, personId)` adds that the person really belongs to the tenant.
`banglaWords/{tenantId}__{personId}` (a reader's own list) is written by exactly that pair. This proposal reuses it **unchanged**; it introduces no new kind of authority and no new helper.

| Fact | Allowed | Refused |
|---|---|---|
| The student themself | read, create, update own | another student's |
| A co-enrolled teacher | read, create, update | a teacher who is not co-enrolled |
| The guardian of a child | read, create, update the child's | someone else's child |
| Owner / prime / platform administrator | read, create, update | none inside the tenant (owner/prime of *another* madrasah is refused) |
| A person of another madrasah | nothing | the isolating case: `isSelfPerson` is true but `personInTenant` is false |
| Signed out | nothing | everything |

Reads are `get` by document id only. There is **no `list`**, so no index and no whole-collection scan. A signed-in user may "read" a document that does not exist
(the read-before-create probe the app does before deciding create or update); a nonexistent document exposes nothing, and an existing one is still refused.

## 5. What the Rules enforce, and what they do not

Enforced at the database: who may write; the exact field set; the document id equals `tenantId__personId[__s<surah>]` (this is what pins identity: a document can never be repointed at another tenant, person or surah);
`surah` is an integer from 1 to 114; the two maps are maps with at most 500 / 2000 entries; timestamps are timestamps; `createdBy` is the writer on create and never changes; `createdAt` never changes; **delete is always refused** (I4/D6: "forgotten" is a `state`, not a deletion).

Validated by the app, not by Rules: the contents of each map entry (which `state`, which prompt id). A Rule cannot walk an arbitrarily keyed map.
This is the same accepted trust boundary as `records.entries` and `banglaWords.words`, not a new gap. The worst a hostile writer can do is write wrong values into a document they were already entitled to write.

Cost: every rule is a fixed handful of `get()`/`exists()` calls whatever the maps hold; document size never enters a rule. This is checked (a full 500-term and a full 2000-prompt document are written, then rewritten).

## 6. Proof

- `tests/firestore/stumble-progress-v1.proposed.rules`: the two match blocks. The deployed helpers are lifted by name out of `firestore.rules` by the suite, so a helper changing there changes what is tested (the `bangla-words` method).
- `tools/firestore-emulator/stumble-progress-v1.rules.test.mjs` (`npm run stumble-progress`): every denial is paired with an allow that differs in **one** fact; a positive control proves each create really is a create; a full-size document is written and rewritten.
- `tools/firestore-emulator/stumble-progress-v1.mutate.mjs` (`npm run stumble-progress-mutate`): breaks one condition at a time, by name; the suite must go red on each. A mutant whose anchor is missing or ambiguous fails the run. Mutants that cannot change an outcome are listed by name in the script and why (same convention as `bangla-words.mutate.mjs`).
- Emulator project `demo-mmsa-stumble-progress`, port 8101, rejects any id without the `demo-` prefix.

Known noise, stated rather than hidden: when a create is refused, Firestore also tries the sibling `update` clause, where `resource` is null, and logs an "evaluation error" next to the real denial. Both are denials; none of the logged refusals is an expression-budget refusal (checked: the log contains no "exceeded" / "maximum").

## 7. What the Owner publishes, and what comes next

1. The Architect reviews this PR (no merge of Rules here).
2. When the Architect prepares the deployment candidate, the Owner pastes the two blocks into the Firebase console. Until then the app does nothing new.
3. After the Rules are live the Architect wires the Stumble page: read on arrival, write after each unlock, keep the device copy as the offline fallback, and merge by `since` (later wins) so two devices never lose an unlock.
   That wiring is **not** in this change and needs its own PR and the Architect's decision.

If the Owner changes their mind, deleting two collections' blocks reverts everything; no existing document, rule or page depends on them.
