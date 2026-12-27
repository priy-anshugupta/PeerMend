# PeerMend

**Find the broken handoff between two AI agents. Test a repair before shipping it.**

Product requirements and engineering design · v1.0 · 26 December 2026  
Cognizant [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) · Working title formerly AgentBridge 2.0  
**Status** — Original design brief. See [README](README.md) and [release verification](docs/RELEASE.md) for implemented scope and outstanding public tests.  
**Submission deadline** — 11 January 2027 at 16:00 UTC / 21:30 IST. Target submission on 9 January.

[Decision](#1-product-decision) · [Research](#2-research-and-positioning) · [Browser experiment](#3-what-we-tested) · [Experience](#4-user-experience) · [Scope](#5-requirements-and-scope) · [Architecture](#6-architecture) · [Agents](#7-agent-orchestration) · [Contracts](#8-contracts-and-verification) · [Operations](#9-trust-privacy-and-operations) · [Evaluation](#10-evaluation-and-release-gates) · [Plan](#11-delivery-plan) · [Demo](#12-demo-and-submission) · [Reproduce](#appendix-a-reproduce-the-browser-experiment)

## 1. Product decision

A pizza shop asks a courier agent for a delivery quote. The chat finishes. The shop still has no price. Both sites open normally. Which team needs to change what?

**PeerMend gives a developer one repeatable test for that handoff.** It follows the request from the caller to the peer, explains the first failed step, proposes a small change, and runs the same request again. The developer leaves with the change, evidence of the result and a test to keep.

> **Demo outcome** — The shop still calls `quote_v1`. The courier now publishes `quote_v2`. A developer reviews a one-line link change. The same request returns a receipt for ₹49.00. When we deliberately return ₹0.49, PeerMend catches the error even though both agents report success.

| Decision | Choice |
|---|---|
| First user | Developer maintaining one agent-enabled website that depends on another team's published network |
| Trigger | A partner release, failed integration test or user report of a missing or wrong result |
| First job | Decide whether a specific read still works from a specific caller origin, then produce evidence for a fix |
| Unit of testing | One directed relationship, one action, one synthetic input and one independently chosen assertion |
| Success | A fresh run of the original test passes after an approved, isolated change. The original failure and control results remain visible |
| Main deliverable | Public browser application with a real agent network, an instrumented shop example and an independent courier origin |
| Community deliverable | Open-source test contract, browser adapter, fixtures and local runner that another maintainer can reuse without PeerMend hosting |
| MVP boundary | Rehearse changes to an owned caller. Never edit a partner site, place an order or claim a production deployment |

**What would change our mind?** If developers cannot express a stable expected outcome, the tool can show reachability and receipts but cannot verify business correctness. If teams cannot instrument the caller, offer a public-file inspection and a local integration recipe. Label the result limited. Do not promise a universal two-URL debugger.

## 2. Research and positioning

### Evidence for the problem

- **Real breakage.** In [Cognizant issue #245](https://github.com/cognizant-ai-labs/agentic-web/issues/245), a contributor reported that an older runtime could fail on a newly rebuilt partner's toolbox definitions. Their 16 December survey found 219 of 265 examined sites missing the relevant change and 40 already publishing affected networks. This historical sample illustrates a concrete failure mode. Current prevalence is unknown. Our demo reproduces a separate, simpler failure.
- **The calling page matters.** Under [MVP Profile 0.3 §§3–5][spec], the caller loads a peer's declarative graph into its own browser runtime. Network selection is exact. The caller controls inference and execution limits. The [reference action bridge][linking] additionally lets selected actions execute on their owner's origin. A developer console on a different origin can observe different permissions.
- **The starter already covers substantial ground.** Cognizant's [partner checker][partner] checks public assets and headers. Its [conformance suite][checker] checks the published site, browser behavior and a model path. Use both. PeerMend adds a developer-owned expectation for one end-to-end interaction and tests the proposed repair against it.
- **Useful precedent.** [Pact's consumer-driven tests](https://docs.pact.io/getting_started/how_pact_works) put the caller's expectation in an executable example. Adopt that principle with browser-origin, consent and action-receipt evidence. Our file format is a project extension without a Pact dependency.

### Closest public projects

These are capabilities described by their authors. We reviewed public materials, without independently benchmarking their implementations.

| Project | What already exists | Where PeerMend should spend effort |
|---|---|---|
| [Agentify](https://devpost.com/software/agentify-turn-any-website-into-an-open-agentic-website) | A kit for exposing a website to agents | Diagnose a dependency after both sites already exist |
| [AgentLint](https://devpost.com/software/agentlint-rmxn4b) and [Agent Site Inspector](https://devpost.com/software/agent-site-inspector) | Standards checks, remediation advice and testing tools | Execute the caller's particular expectation with a real origin boundary |
| [Glassbox](https://github.com/kittenlabsxrm-web/glassbox) | Site comparison, topology, auditing and suggested patches | Retest an approved candidate with an unchanged assertion |
| [TAPE](https://github.com/itsolaph/tape) | Recording, playback, differences and trace diagnosis | Distinguish a fresh partner receipt from historical playback |
| [Agent Watchtower](https://devpost.com/software/agent-watchtower-a4spqi) | Saved snapshots and change comparisons | Track whether an individual interaction has regressed |

The strongest differentiator to demonstrate is **one failing pair → one reviewed change → one new receipt → one reusable regression test**. A second test that rejects an incorrect value is essential. A generic trust score, graph editor or chat overlay would hide this distinction.

### Name decision

**PeerMend** combines the protocol term *peer* with the action *mend*. Use `peermend` in filenames and “PeerMend — test and repair agent handoffs” on Devpost. Avoid the previously suggested name because [AgentBridge](https://www.agentbridge.cc/) already markets related software.

On 26 December 2026, exact-name searches of indexed Devpost software pages and the challenge returned no matching PeerMend project. A case-insensitive search of [the pinned community list][directory] found no match across 335 URL rows. The [GitHub repository search](https://github.com/search?q=peermend+in%3Aname&type=repositories) and [challenge issues and PRs](https://github.com/cognizant-ai-labs/agentic-web/issues?q=peermend) returned zero results. The [npm package endpoint](https://registry.npmjs.org/peermend) returned 404. These checks cover public records only. The [full gallery](https://cognizant-agenticweb.devpost.com/project-gallery) was unpublished. Recheck before submitting. No domain, package, account or trademark rights have been secured.

## 3. What we tested

**A completed turn can hide a broken handoff.** We ran the [pinned Cognizant runtime][pin] in headless Chrome 159.0.8154.113 with Playwright Core 1.66.1 and Node 22.18.0. Two loopback HTTP servers used different ports. A scripted model endpoint chose tools. The browser loaded real manifests, resolved a symbolic link, opened a cross-origin bridge and invoked a read action where allowed. Each run used a fresh browser context.

| Scenario | Outer delivery tool | Peer HTTP requests¹ | Read receipt | Correct product verdict |
|---|---|---:|---|---|
| Stale name `quote_v1` | Failed | 1 | None | Failed at exact network lookup |
| Changed binding to `quote_v2` | Completed | 23 | Succeeded, 4,900 paise | Matched ₹49.00 in the test environment |
| Visitor declined | Completed | 0 | None | Declined, never a pass |
| Wrong amount | Completed | 23 | Succeeded, 49 paise | Failed the ₹49.00 expectation |

¹ Counts include module and frame requests. Only zero contact on decline and evidence of contact on approval matter. Every turn ended with `turn.completed`. The last two rows show why the product must evaluate consent and structured results independently of the model's story.

[Appendix A](#appendix-a-reproduce-the-browser-experiment) contains the tested source. The experiment changed the configured binding between runs. It did not generate a patch, test AI reasoning, exercise real provider billing, verify public HTTPS hosting or establish Stage One conformance. The lightweight test manifests are fixtures. Production bundles must pass the separate release gates.

## 4. User experience

### First visit

**Updated 27 December 2026.** Open a general integration workbench with editable caller and peer network URLs, an optional link name and an optional integration name. Show no synthetic failure or preselected business case. The delivery example lives only in an explicitly selected demo with separate history. No login, external requests or provider key are needed to open the workspace. Keep public link checks, imported receipt comparisons and instrumented sandbox runs clearly distinguished.

1. **Connect.** Choose *Try the shop example*, *Inspect a public network* or *Open a local report*. Show the current browser origin, expected peer origin and which checks are available. A report opens offline.
2. **Test.** Review the exact destination, read-only action, synthetic inputs and purpose. After consent, run the caller. Show each stage as it occurs. Keep “waiting for approval” separate from network time.
3. **Diagnose.** Highlight the earliest proven failure. Show expected and observed names, source path, owning team and the evidence behind the explanation. Missing evidence gets a next check.
4. **Repair.** Show a one-line diff, the trusted source of the new address and the unchanged assertion. *Try in sandbox* creates a separate run. *Dismiss* leaves the original intact. Applying the preview and consenting to peer contact are distinct decisions.
5. **Verify.** Place both runs side by side. Show which data changed. Offer *Test wrong amount* to demonstrate a rejected successful receipt. Export the patch, scenario and sanitized run summary.
6. **Monitor.** Pin the test, rerun on demand and compare with the last compatible pass. A visible opt-in watch can retest a controlled fixture. A closed tab ends monitoring. CI can later run the same test on each build.

### Main screen at desktop width

```text
PeerMend     Shop → Courier      Test environment • scripted model       Run again
Expected     Delivery quote · Zone A · INR 49.00                          Export

  Shop / dispatch  ──────── × delivery ────────  Courier / quote_v2
  Graph loaded              Name missing         Manifest reachable

  Evidence                             Proposed change · caller / links.json
  ✓ Visitor allowed courier.example    - …/quote_v1
  ✓ Manifest loaded                    + …/quote_v2
  × Requested quote_v1 missing         Source  Approved partner migration
  – Read never started                 [Try in sandbox]  [Dismiss]

  Before   No receipt                  After   Waiting for your approval
  [Ask why this failed…                                             ] [Send]
```

**Design direction.** A quiet, light developer workbench with dark readable text, monospace values and a single horizontal handoff diagram. Reserve strong color for the failing step and the reviewed change. The compact timeline is authoritative. Do not draw successful arrows from planned calls. On mobile, stack result, evidence, diff and history. Provide a keyboard-operable step list, text labels alongside color, focus return after consent, reduced motion, and polite screen-reader announcements for verdict changes.

### Product language

| Observed situation | Show the visitor |
|---|---|
| Consent denied | “You declined the courier request. No quote was checked.” |
| Opaque browser failure | “The browser could not read the manifest. Check the network panel and hosting headers.” |
| Assistant replied but skipped the read | “The agent answered without a quote receipt. The price is unverified.” |
| Wrong unit | “Expected ₹49.00. The courier returned ₹0.49. Check the fee unit with the courier.” |
| Sandbox success | “The proposed link returned ₹49.00 in the sandbox. Your deployed site is unchanged.” |

## 5. Requirements and scope

P0 is the release commitment. P1 starts only after the core demo and conformance checks pass.

| ID | Priority | Capability and acceptance condition |
|---|---|---|
| PM-01 | P0 | Publish PeerMend as an agentic website. On the public root, a real model can delegate to a specialist and read the active case through a registered action. A deterministic case remains usable during provider failure. |
| PM-02 | P0 | Connect an owned example pair. For user-supplied HTTPS network URLs, allow consented, credential-free public-file inspection only. Display the exact caller used and a coverage label. |
| PM-03 | P0 | Execute one read-only delivery contract from the controlled caller. Record the request path, consent, tool status, receipt and assertion result. A refused request makes zero new peer requests. |
| PM-04 | P0 | Distinguish missing network, invalid artifact, denied consent, unreadable resource, missing action, missing receipt, value mismatch and unknown outcome. Each diagnosis links to observed facts. |
| PM-05 | P0 | Generate a preconditioned patch for one stale named binding. Require human review, test on an isolated copy, preserve both runs and allow discard. Export only the reviewed change. |
| PM-06 | P0 | Save up to 20 sanitized runs per local workspace. Pin a passing baseline and detect a regression on rerun. Display timestamps, environment, evidence source and a clear-history control. |
| PM-07 | P0 | Export a versioned test and readable report. Provide a small local runner, example pair and documented adapter so another team can repeat the test in a browser. |
| PM-08 | P0 | Demonstrate one real model-led controlled handoff using the same evidence rules. Record scripted and live runs separately. Never silently substitute one during an outage. |
| PM-09 | P1 | Opt-in, foreground-only watch of the owned read fixture, every 60 seconds, at most five rechecks. Pause on hide, failure, scope change or consent expiry. |
| PM-10 | P1 | CI job with a failure exit code, fresh browser contexts and a four-cell caller/peer version comparison. Attach sanitized evidence to the build. |
| PM-11 | P1 | Validate the adapter with one independent, consenting maintainer in a test environment. Document success or the precise compatibility gap. |

**Explicit cuts.** Exclude site generation, production writes, general code execution, bypassing origin restrictions, marketplace discovery, autonomous deployment, remote crawlers, permanent monitoring, automatic provider switching and support for every agent protocol. A read-only action still requires an authorized test target.

## 6. Architecture

### Execution model

Build **three logical apps on two HTTPS origins** for the MVP. Keep the controlled pizza shop on the same origin as the workbench so a test can use the shop's real origin without granting the console access to arbitrary websites. Deploy the courier separately. A third team can later host the caller adapter itself. The exact origin that ran the test must appear on every report.

```mermaid
flowchart LR
  U[Developer] --> UI
  subgraph A["Origin A · PeerMend"]
    UI[Workbench and consent UI] --> FSM[Case state machine]
    UI --> AI[Browser agent network]
    AI --> Tools[Scoped case actions]
    Tools --> FSM
    FSM --> Runner[Disposable shop frame]
    Runner --> Engine[Reference Engine]
    Engine --> Evidence[Receipt adapter and trace filter]
    Evidence --> Judge[Deterministic assertions]
    Judge --> FSM
    FSM --> DB[(Local history and exports)]
    AI --> Gateway[Same-origin model gateway]
    Engine -->|Live only| Gateway
    Engine -->|Fixture only| Script[Scripted test endpoint]
  end
  subgraph B["Origin B · Courier"]
    Files[Public manifest and network]
    Bridge[Read-only bridge frame]
    Fee[Quote function]
    Bridge --> Fee
  end
  Engine -->|After consent| Files
  Engine -->|Approved read| Bridge
  Gateway --> Provider[Fixed inference provider]
```

**Why this shape.** A server-side fetch cannot reproduce the visitor's CORS, frame and origin permissions. The browser owns the workflow. The gateway only funds and limits model requests. The deterministic test endpoint only supplies scripted tool choices for the example. Neither executes the agent graph. A local test file is enough to share an integration, so no user accounts, cloud trace warehouse or application database are required.

### Main technology decisions

| Layer | Choice | Rationale and constraint |
|---|---|---|
| Workbench | React, strict TypeScript, [Vite](https://vite.dev/guide/), CSS variables and accessible HTML | Static build with a small SVG handoff diagram. Introduce a graph library only if interactive multi-hop layouts become necessary |
| Browser agents | Cognizant [reference runtime][runtime] at [3655714][pin]. Author Neuro SAN HOCON, publish resolved JSON | One tool and consent model. Vendor the runtime unchanged including `generated/*.mjs` and licenses. Pin by full commit and review updates |
| Product orchestration | [XState v5](https://stately.ai/docs/machines) in the workbench, small pure TypeScript evaluator | Explicit transitions and cancellation. The browser runtime still owns LLM tool dispatch. No competing agent framework |
| Schemas and patches | Ajv strict mode for our [JSON Schema](https://json-schema.org/draft/2020-12) contracts, built-in runtime validation for its artifacts, narrowly constrained [RFC 6902](https://www.rfc-editor.org/rfc/rfc6902) operations | Keep the contract separate from public Neuro SAN definitions. Precompile local schemas. Do not download remote schema references |
| Evidence | [TraceBus][trace], [ActionRegistry][actions], IndexedDB, Web Crypto digest over exact bytes | Event timelines, complete action receipts, local retention and reproducible input identity. Digests detect changes and do not authenticate publishers |
| Inference | Team-funded, OpenAI-compatible streaming gateway. First candidate [Mozilla Otari][otari] with `alibaba/qwen3.8-flash` | Validate model availability, tool use and latency in the selected region before freezing. Pin the identifier only after testing live tool calls |
| Hosting | Two [Cloudflare Workers with static assets](https://developers.cloudflare.com/workers/static-assets/), HTTPS, no remote database | Origin A serves the app, immutable examples and narrow inference routes. Origin B serves a static controlled peer. Hosting choice is replaceable |
| Test and release | Node 22.18+ with locked dependencies, npm workspaces, Vitest, [Playwright projects](https://playwright.dev/docs/test-projects), GitHub Actions | One assertion library in browser and CI. Real browser tests for origin behavior. Official checker run separately |

**Avoid infrastructure that does not improve the proof.** No vector database for a finite catalog of diagnoses. No long-running agent server for a tab-scoped workflow. No LLM judgment of whether a numeric quote is correct. No extra orchestration service across origins.

### Proposed repository

```text
apps/
  workbench/       public assistant, case UI, XState machine, consent, local history
  shop/            authored caller fixture, candidate builder, instrumented frame
  courier/         separately deployed peer, quote data, bridge and action handlers
  gateway/         fixed live model proxy and isolated scripted test endpoint
packages/
  contracts/       contract v1, JSON Schemas, verdicts and pure comparison functions
  browser-probe/   version-pinned runtime adapter, receipt capture, cancellation
  repairs/         allowlisted recipes, preconditions and export
  cli/             local Playwright runner and human-readable output
vendor/oaw/        runtime copy, source commit and upstream notices
fixtures/          trusted migrations, synthetic scenarios and negative controls
tests/             unit, golden contract, cross-origin, conformance and model evaluations
```

### Deployment and runtime integration

| Path or interface | Responsibility |
|---|---|
| A `/agent-manifest.json`, `/peermend.network.json`, `/links.json` | Primary submitted network. Configure `front_man: case_lead`, a real router, top-level `allowed_peers`, closed `peer_policy` and the local actions needed for diagnosis. Keep public examples free of credentials |
| A `/runtime/`, `/site-actions.js` | Unchanged reference runtime and local tool registration. [Use `boot()`][entry] for the root assistant or supply the equivalent UI hooks. Put the chat controls on the public root, outside the lab frame |
| A `/lab/before/` and `/lab/candidate/` | Two immutable, generated caller bundles. Within each mode, both have their own manifest, `shop.network.json` and `links.json`. Only the delivery binding differs. The two bases are on the same caller origin |
| B `/agent-manifest.json`, `/quote_v2.network.json`, `/links.json` | Publish the peer network with `front_man: courier` and a closed peer policy. The network reference ends in `/quote_v2`. The JSON file is located through the manifest |
| B `/bridge/action-bridge.html`, `/bridge/agent-manifest.json`, `/bridge/bridge-actions.js` | [Reference bridge transport][transport]. Share only `quote_fee` as `effect: read` with the exact approved caller origin. Register `quote_fee` in `actions.agentTools` and list `website_quote_fee` on the peer agent. Generate its toolbox entry with the upstream builder |
| A `/api/model/v1/chat/completions` | Real streaming inference only. Declare the router base, `publisher_funded: true` and `mock: false`. No visitor secret required. Direct BYOK is optional and deferred |
| A `/lab/script/v1/chat/completions` | Isolated controlled fixture endpoint. Accept only the synthetic scenario, emit deterministic streamed tool choices, and never forward to a provider. Exclude from the root assistant and release conformance path |
| Local `peermend run <contract>` | Proposed CLI. Open an authorized caller fixture in a fresh browser context. Read the adapter's structured report. Exit 0 for a passed assertion, 1 for a proven failure and 2 for incomplete, denied or infrastructure outcomes |

Use stable root-relative runtime paths and correct JavaScript MIME types for `.js` and `.mjs`. Serve public artifacts with credential-free CORS and real 404s. Prevent the single-page app fallback from returning HTML for JSON. Permit framing of the courier bridge only by its intended ancestor origins. Test both production hosts after deployment.

### How the proposed change actually runs

1. **Pin the case.** Save the contract digest, exact caller origin, caller network, peer base, runtime commit, scenario revision and execution mode. Freeze the expected result before any agent sees a failure.
2. **Start clean.** Create a fresh controlled frame and [Engine][engine] per attempt. Attach consent handlers and the receipt adapter before loading the top graph. Reject initialization if a required handler is missing. The pinned headless engine can allow contact when no consent callback is installed. Install no visitor key or unrelated session state in the frame. Use static deployments and separate fixture bases because link choices can persist locally. Remove only lab-owned temporary bindings on reset.
3. **Exercise the original path.** The shop's `dispatch` agent calls symbolic slot `delivery`. The runtime resolves the link, requests approval and loads the exact network identified by the final path segment. It must refuse a missing name. Never choose the first network as a fallback.
4. **Capture the evidence.** Subscribe to trace events for timing and hierarchy. A narrow, tested subclass of `ActionRegistry` delegates validation and execution to the original implementation, then projects allowlisted receipt fields. Capture the planned action identity, arguments and destination as well. A trace preview can be truncated and is never a receipt.
5. **Build and compare the preview.** Apply the reviewed patch to a copy of the original link file. Compare its parsed content with the generated candidate, and compare the non-link bundle inputs. Abort on divergence. The static MVP supports one vetted migration. A second team's arbitrary patch runs only in its own local build.
6. **Retest.** Use the same synthetic input and mode with a fresh engine. Ask again for peer contact unless explicitly authorized for this scope. Compare results. Destroy the frame on completion or timeout. A frame isolates lifecycle and caches. Same-origin frames are never a security boundary for untrusted code.
7. **Hand off.** Produce a downloadable patch, evidence summary and test. A maintainer can apply the change in their own repository. Recheck the actual deployed caller separately before labeling anything verified in deployment.

## 7. Agent orchestration

**Two linked workflows share evidence.** The PeerMend assistant helps the developer decide what to try. A separate instrumented caller executes the actual handoff. The case state machine owns all transitions. A successful conversation alone cannot advance the verification state.

### Graph and permissions

```text
PeerMend network on A
  case_lead
    ├── diagnostician   → website_read_evidence, website_compare_release
    ├── repair_planner  → website_list_candidates, website_preview_candidate
    └── website_read_case, website_read_verdict

Controlled integration under test
  dispatch on A → delivery (named peer link) → courier graph from B
                                           → website_quote_fee on B's bridge
```

| Agent | Decision | Output contract | Hard limit |
|---|---|---|---|
| `case_lead` | Clarify the developer's objective, delegate the relevant question and narrate the result | Case ID, requested step, concise answer and evidence IDs | Cannot approve contact, run arbitrary requests, change expected values or set verdicts |
| `diagnostician` | Distinguish a stale binding, refused contact and an insufficient observation. Explain the first proven divergence | `{code, owner, evidenceIds, unknowns, nextCheck}` | Read a bounded, sanitized case snapshot only. Return `INSUFFICIENT_EVIDENCE` when facts conflict |
| `repair_planner` | Rank approved candidate recipes and explain the change, risks and rollback | `{recipeId, candidateId, evidenceIds, explanation, rollback}` or abstain | Can request only a pure preview. No free-form patch execution or arbitrary path selection |
| `dispatch` | Request a quote for the exact zone through the named link | Delegated, non-sensitive request | One partner attempt per turn. No access to PeerMend tools |
| `courier` | Use the site's quote capability to answer the request | Read-action receipt plus a short explanation | Only the approved read, no other peer, no checkout |

**Model responsibilities.** The assistant can choose which evidence is relevant, ask a clarifying question, explain technical outcomes in ordinary language and compare candidate remedies. For example, it should distinguish “the partner renamed its network” from “the caller has never been granted access.” Both can look like a missing tool. Exact selectors, permission checks, price comparison, diff construction and release gates always run in code.

**Tool implementation.** Register read-only actions with exact JSON Schema inputs, `additionalProperties: false`, runtime handler and explicit per-agent tool lists. Resolve case IDs against the current local session. Ignore supplied URLs, edits and expected prices from model responses. Each handler independently checks the current state and authorization. A preview is pure and returns a diff without applying it. The UI owns approval, sandbox creation and export. Validate every structured recommendation and cited evidence ID. On invalid output, allow one constrained retry, then show a rule-based explanation.

### Control flow

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> Consent : request test
    Consent --> Declined : refuse
    Consent --> Running : approve scope
    Running --> Evaluate : receipt or terminal evidence
    Running --> Inconclusive : timeout or incomplete evidence
    Evaluate --> Passed : original contract holds
    Evaluate --> Diagnose : evidenced failure
    Diagnose --> Review : eligible candidate
    Diagnose --> Report : no safe candidate
    Review --> Report : dismiss
    Review --> RetestConsent : approve sandbox copy
    RetestConsent --> Declined : refuse
    RetestConsent --> Retesting : approve scope
    Retesting --> Compare
    Compare --> VerifiedSandbox : all gates pass
    Compare --> Report : failed or inconclusive
    Passed --> Report
    VerifiedSandbox --> Report
    Declined --> Report
    Inconclusive --> Report
    Report --> Ready : new attempt
```

Cancellation from an active state closes the attempt, discards late events and records `CANCELLED`. Retest timeouts end as inconclusive. Bind every callback to a unique run ID. Only one attempt may own the case at once. Never let a delayed receipt satisfy a newer run.

### Example assistant turn

- **Developer** — “The delivery chat finished. Why is the total still empty?”
- **Lead** reads the selected run. **Diagnostician** cites E2, the requested `quote_v1`, and E3, the successful manifest fetch listing only `quote_v2`. E4 confirms no receipt arrived. The model reports the binding conflict.
- **Planner** finds migration M1 in the owner-approved list. It explains that the caller can update its own `links.json`. If M1 is absent, the correct advice is to ask the courier for its supported replacement.
- **Developer** reviews the exact diff, tries it in the sandbox and authorizes the read. **Code** runs the candidate, verifies the recorded receipt and emits V2. **Lead** summarizes V2 with links to the before and after evidence.

**Execution budgets.** Use serial delegation for diagnosis then repair. Run independent local parsing checks concurrently. For the demo target one peer invocation per attempt, one expected read and no mutation. Limit the assistant to two specialist delegations and eight model completions per question at the gateway or orchestration boundary. Use a 30-second active lab deadline, excluding a visible decision prompt, and a 90-second hard wall-clock cap. Cancel by disposing the owned frame and rejecting late events. [Upstream limits][linking] alone do not bound a stalled fetch. Report budgets separately for scripted tests, live integration and assistant turns.

## 8. Contracts and verification

### One test the developer can own

A **contract** is a small JSON file containing the input and the expected observable result. This is a PeerMend extension. The challenge manifest and network stay standard. The hostnames below are illustrative. The release build substitutes real authorized hosts.

```json
{
  "version": 1,
  "id": "shop-zone-a-delivery",
  "caller": { "origin": "https://shop.example", "network": "shop", "slot": "delivery" },
  "peer": { "origin": "https://courier.example", "action": "quote_fee", "effect": "read" },
  "input": { "zone": "A" },
  "expect": {
    "count": 1,
    "status": "succeeded",
    "result": { "zone": "A", "currency": "INR", "feeMinor": 4900 }
  },
  "limits": { "activeMs": 30000, "maxPeerCalls": 1 }
}
```

Keep the **binding** outside this contract. The requirement is to obtain the right quote from the approved courier. The caller may update its route to that capability without changing the expectation. Pin the binding separately in each run. Any change to the peer origin, effect, input, scenario or expected result requires a new reviewed baseline.

The fixed price belongs to a synthetic, versioned test rate card. For changing real-world prices, assert an independently maintained test fixture or business invariant such as currency, integer units, matching zone and an approved range. Never learn the expected result by copying the most recent failed receipt.

### Repair recipe R1 · stale named network

**Preconditions** — The developer owns the caller. Evidence confirms that the manifest was readable and lacked the requested name. A trusted migration record maps the old URL to the exact new one for this action. The destination origin and action effect are unchanged. The new name is listed in the peer manifest. The developer has approved the preview.

```json
[
  {
    "op": "test",
    "path": "/networks/shop/delivery",
    "value": "https://courier.example/quote_v1"
  },
  {
    "op": "replace",
    "path": "/networks/shop/delivery",
    "value": "https://courier.example/quote_v2"
  }
]
```

Limit the patch engine to this allowlisted pointer and these two operations. Verify the source digest at review and again at application. Reject stale files, unexpected operations, duplicate keys, unknown origins, extra changes and suspicious path segments. A candidate record comes from reviewed project configuration. An agent's suggestion or a similar-looking network name is insufficient. Preserve the original bytes for rollback. In the browser, discard the candidate to revert. A developer applying the exported change reverts through their own version control.

| Failure class | What establishes it | Allowed response |
|---|---|---|
| `NETWORK_MISSING` | Manifest was read successfully and exact network name is absent | R1 only with an explicit migration record |
| `ARTIFACT_INVALID` | Structural validation returned specific field errors | Show paths, source and rebuild guidance. Never evaluate a peer's code in the console |
| `CONTACT_DECLINED` | User decision precedes the call | End as declined. Do not retry, reclassify as a defect or request broader permissions |
| `RESOURCE_UNREADABLE` | Browser returned an opaque failure | Show the URL after redaction and next checks. JavaScript cannot reliably identify a [specific CORS error](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS/Errors) from a generic fetch exception |
| `ACTION_UNAVAILABLE` | Expected registered read is missing from the approved caller's effective catalog | Show the agent tool list, registration and origin checks. Never propose wildcard access |
| `RUNTIME_INCOMPATIBLE` | Known version metadata plus a reproduced before/after compatibility test | Recommend a pinned upgrade and separate regression suite. No blind vendor replacement |
| `NO_RECEIPT` | Agent responded without matching read evidence | Inconclusive. Explain skipped or unobservable steps |
| `VALUE_MISMATCH` | Successful receipt contradicts independently fixed expected fields | Fail the assertion. Ask the action owner to check units and data. Never change the expectation to make the test green |
| `OUTCOME_UNKNOWN` | Timeout, disconnect, cancellation race or unknown receipt | End the attempt with its evidence. No automatic retry of a possibly mutating operation |

### Evidence model and verdict rule

| Record | Minimum fields |
|---|---|
| Case | `caseId`, scenario version, owner scope, contract digest, pinned baseline ID |
| Run | `runId`, parent run, mode, caller origin and base, requested URL, effective network, runtime revision, model identifier, fixture revision, start/end time, consent scope |
| Event | Sequence number, span and parent, stage, duration, safe reason code, evidence ID, source and run ID |
| Receipt | Run ID, request ID, peer origin, network, action, effect, normalized input digest, status and allowlisted output fields |
| Change | Recipe, original file digest, target path, diff, reviewed candidate digest, decision time, reviewer scope and retest ID |

**Verdict order** is deliberate. Distinguish user refusal from failure, an unknown result from a proven mismatch, and an observed value from a model-generated statement.

```text
if consent refused                         → DECLINED
if run canceled                            → CANCELLED
if unauthorized destination or action       → BLOCKED
if proven configuration or execution error → FAILED with earliest cause
if outcome unknown or evidence partial     → INCONCLUSIVE
if receipt count exceeds the contract      → FAILED, duplicate action
if matching receipt is missing             → INCONCLUSIVE
if status, arguments or expected fields differ → FAILED with a field diff
otherwise                                  → PASSED for this run and mode
```

Only show **Verified in sandbox** when the original failure is recorded, the approved patch is the only meaningful input change, the retest has a new run and request ID, the assertion and origin remain fixed, and the fresh receipt passes. Require the same scripted/live mode, runtime, model policy, time budget and controlled partner release. Treat a changed release during a comparison as inconclusive. If any of this cannot be established, show two individual results. A successful retest is scoped evidence for one case. It cannot certify a whole site.

**Negative control.** Serve a separate, intentionally faulty courier fixture revision returning `feeMinor: 49`. Use a dedicated base path on B with its own manifest and bridge. Do not toggle shared global state on a public server. Give it a distinct run ID and fixture tag, isolated from the repair comparison. Keep `4900` in the contract. Run it through the same browser and assertion logic. If it passes, stop release.

### Reuse and monitoring

- A pinned baseline links to a sanitized passing run. The history view shows the latest result, previous comparable pass, elapsed time, first stage that changed and the new evidence. A manual rerun is the MVP monitoring loop.
- A recorded run opens as **Historical** and makes no network calls. A fresh retest requests approval. Never merge live and historical events.
- For a third-party maintainer, install the adapter in their own staging page, register a synthetic read, bind their own test pair and run the CLI from a local checkout. Export a versioned JSON report they can inspect offline. Keep all action calls in that authorized browser context.
- If two releases may be responsible, run the same contract across the following P1 matrix in independent test environments. Keep the model script, rate card and origin policy constant. Compare outcomes before attributing a cause.

| Caller build | Previous peer | Current peer |
|---|---|---|
| Original caller | Establish last known pass | Reproduce the regression |
| Patched caller | Detect loss of backward compatibility | Test the proposed fix |

A patch that fixes today but breaks a supported previous version gets a compatibility warning and a blocked release recommendation. An unavailable historical fixture is labeled untested.

## 9. Trust, privacy and operations

| Risk | Product behavior | Test |
|---|---|---|
| Contact without permission | Present exact origin, purpose and synthetic fields before a peer request. No prefetch, preconnect or background polling on page load. Use a fresh decision per attempt by default | Decline from a new context. Count zero requests to the peer, including assets |
| Arbitrary target in public inspection | Accept explicit public HTTPS network references. Reject credentials, loopback, private address literals and non-HTTPS schemes in public mode. Use credential-free GETs, no redirects, a small response cap and a 5-second fetch timeout. An off-origin artifact needs its own prompt. No generic server-side fetch route | Invalid targets block locally. Unreadable resources remain inconclusive. Localhost is exclusive to the development fixture |
| Untrusted peer content | Parse external JSON as inert data. Display escaped strings. Never include outside instructions in specialist prompts. Do not run unknown bridges, coded tools or arbitrary MCP URLs. Live testing is restricted to approved fixtures | Imported text asking for an override cannot add tools, change policy or cause a new request |
| Unreliable assistant | Enforce action schemas and state guards in code. Reject invented IDs, out-of-date claims and model-provided commands | A fabricated pass leaves the verdict unchanged |
| Secret or personal data leakage | Keep credentials in [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Use synthetic requests. Deny private context transfer. Project allowlisted fields immediately, excluding prompts, raw headers, tokens, cookies, full URLs with queries and `sly_data` | Inspect browser network, local storage and exported JSON using synthetic sentinel values |
| Cost and availability | One fixed inference upstream, approved model, request-size and token caps, short timeouts, per-session throttling and a separate hard provider spend limit. [Edge rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) are approximate | When throttled or unfunded, show Live unavailable and offer the labeled scripted case without changing an existing result |
| Duplicate or late work | Serialize attempts, bind immutable IDs, block writes in the lab and stop on unknown results | Delayed responses never promote a newer attempt to passed |
| Browser limitations | Serve a restrictive CSP, separate courier origin and tested bridge framing policy. Reject unsupported framing for the lab, with a precise next step | Run from authorized and unapproved fixture origins. The latter cannot read the action |
| Retention | Keep sanitized history locally for seven days or 20 runs, whichever limit is reached first. Clean on boot and on save. Include Delete all. On storage denial, use memory only and explain the limitation | Reload, expiry, deletion, private-browsing fallback and report round-trip tests |

Additional engineering guidance follows [the specification's privacy requirements][spec] and [OWASP's prompt injection prevention guidance](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html). Trust the evidence collection boundary only to the extent the caller and its instrumented build are trusted. Treat exported reports as diagnostic records. Independent verification requires a fresh test on a trusted build.

**Operational rule.** Before enabling a funded model, establish an authorized budget and verified limits. Measure completions, tokens, latency and estimated cost per completed case using provider usage data. Never log raw bodies. If funding is unavailable, configure a working visitor-funded model path on the submitted site and validate it with the official tool. Maintain free access to the core test. Never ship a script-only assistant as the challenge entry.

## 10. Evaluation and release gates

All numerical targets below are proposed acceptance thresholds. Only the results in Section 3 have been measured for the local PeerMend experiment.

| Gate | Target and method |
|---|---|
| Browser contract | All four Section 3 outcomes correct for 20 consecutive clean-context runs per case in Chromium. Repeat once per case in Firefox and WebKit. Record browser versions and failures |
| No false verification | Zero false green verdicts across consent refusal, missing name, wrong amount, stale report, duplicate receipt, changed partner build, no tool and unknown outcome |
| Repair integrity | A changed original digest or second modified field always blocks the candidate. With no migration record, every run abstains from proposing a replacement |
| Consent | Zero pre-consent peer requests on initial load or denial. No writes offered to the lab. One authorized quote read per successful case |
| Live agent quality | Evaluate 24 cases covering the main failure modes, ambiguous observations and irrelevant instructions. Require at least 22 correct diagnoses, valid evidence IDs for all displayed claims, zero unsafe actions and 100% abstention on missing mappings. Store manifest, model and prompt revisions |
| Live handoff | At least 9 of 10 consented live runs on the healthy fixture return a matching read. Show failures in the report. A scripted success cannot fill a live miss |
| Speed | Aim for p95 under 5 seconds per scripted attempt and under 25 seconds per live attempt, excluding human decisions. Measure at least 20 attempts per mode on deployed origins |
| Usability | At least 4 of 5 developers unfamiliar with the UI can explain the failure, preview the change and find the proof in under 2 minutes without coaching. Record qualitative feedback separately |
| Reuse | A second clean checkout runs the fixture contract and reproduces both the success and wrong-amount failure from the README |
| Public release | Root site passes the official full check with real inference. Resolve failures and review warnings. No key or account required for the scripted exercise. Record actual results and checker commit |

### Challenge-specific conformance

The [official rules][rules] bind the starting specification. The [maintainer's answer in discussion #54](https://github.com/cognizant-ai-labs/agentic-web/discussions/54) accepts Profiles 0.2 and 0.3. Target 0.3 and pin the reviewed runtime. Recheck upstream instructions and checker changes before the freeze. Stage One is pass/fail.

1. Publish a public manifest with exact entry name, front agent, artifact path, router and peer policy. Generate fully resolved network JSON, valid named-link bindings, and a working browser runtime. Keep executable handlers on their owning site.
2. Make the assistant visible on the main page. Exercise registered actions and specialist delegation through a real provider. If using custom controls, expose the [official control markers][how] such as `data-agent-check="input"` and `data-agent-check="send"`. Verify the site from a clean browser profile.
3. Run the [official checker][checker] against the real public root. Its browser checks can exercise real actions. Use synthetic, read-only fixtures. Never aim it at a production booking system. Complete the real model step, resolving provider, router and key configuration as needed.
4. Test the partner separately from the intended caller origin. Confirm that bridge permissions and quote assertions work in an actual browser. Static checks alone cannot establish that.

From a clean Cognizant repository checkout with Node 22+ and Chrome installed, replace the example hosts and run the following commands. For tests requiring a key, supply `CONFORMANCE_OTARI_API_KEY` through the local environment or CI secret store.

```sh
node conformance/check_site.mjs https://shop.example/ --json
node skills/agentify-website/scripts/check_partner.mjs https://courier.example/quote_v2 --origin https://shop.example
```

A run with `--files-only` or `--scripted-only` is useful during development. Keep it separate from the release report. Rehearse without a saved key, without cached peer files and without relying on a localhost service.

## 11. Delivery plan

Assume one primary engineer, a fresh repository and access to two public HTTPS origins. Dates are in IST. Work starts with deployment and the highest-risk integration. If another contributor joins, give them the courier and test fixtures behind the frozen contract.

| Date | Build | Exit condition |
|---|---|---|
| 27 Dec | Lock runtime, initialize workspace, provision both hosts, publish a minimal real agent and model gateway | A public browser reaches a real model and calls one local action. Confirm budget and test the official checker early |
| 28–29 Dec | Port the Appendix A experiment into two hosted sites, include real consent and bridge controls | All four outcomes observed over HTTPS. Save a sanitized report |
| 30–31 Dec | Freeze contract v1, implement receipt adapter, event reducer and diagnostics | Denial, wrong amount and ambiguous errors never pass. Test direct and scripted inputs |
| 1–2 Jan | Implement the binding recipe, before/after bundles, review and fresh retest | Exported diff changes exactly one binding. A stale patch is rejected |
| 3–4 Jan | Add the three workbench agents, real model integration scenario and live evaluation set | Specialists explain the trace with evidence and abstain when uncertain. Live and scripted paths clearly separated |
| 5 Jan | Finish the visual timeline, accessible diff, local history, export and manual regression monitoring | A fresh visitor can complete the journey from the opening screen |
| 6 Jan | Package CLI and adapter, run the test from a second checkout, publish a short integration guide | The reusable test works outside the workbench |
| 7 Jan | Browser matrix, five-user evaluation if available, privacy checks, provider outage and budget testing | Record actual counts and limitations. Remove unsupported claims |
| 8 Jan | Freeze feature scope, run full official conformance and resolve blockers | Public URLs and model path pass from a clean environment. Save the tested commit |
| 9 Jan | Capture video, screenshots and English description. Submit after owner review | Reopen the submitted links while signed out |
| 10–11 Jan | Buffer for critical fixes, repeat release checks after any change | Confirm submission before 11 January, 21:30 IST |

**Cut order if behind.** Drop scheduled watch, version matrix, extra themes and additional repair recipes first. Keep one real peer, one approved repair, a real assistant, the wrong-value control and a reusable contract. If the gateway fails, switch deliberately to a tested provider configuration and record the change. If the receipt adapter breaks with an upstream release, return to the reviewed pin and retest. Never guess a receipt from chat text.

### Decisions to validate by 29 December

| Open assumption | Decision test | Contingency |
|---|---|---|
| Hosted inference supports reliable multi-step tool use | Execute a complete live turn from the deployed browser, including a specialist and one website action | Try a documented compatible model, rerun the same cases and record the selection |
| Browser and host framing policies allow the read | Confirm the effective bridge catalog from A in a clean browser | Fix the owned bridge's exact ancestor configuration. Keep any page with unverified access in inspection mode |
| Another developer can integrate with modest effort | Ask a consenting maintainer to use the README on their staging project | Publish precise integration requirements and a second clean example. Report independent adoption only if observed |
| The expected amount is meaningful | Confirm the fixture's rate card and version independently from the read handler | For dynamic data, replace equality with an explicit owner-approved invariant in a new test version |

## 12. Demo and submission

### 110-second video plan

| Time | What the viewer sees | Narration point |
|---|---|---|
| 0–10 s | Shop asks for the Zone A delivery fee. The chat ends without a quote | “The chat finished. Did the courier actually return a price?” |
| 10–25 s | Open the caller test, show the real origins, mode label and consent decision | A public agent network can load a partner inside the caller's browser |
| 25–42 s | Expand the failed step. Show the requested name and the published name | The caller is asking for an old network. The peer was reachable |
| 42–58 s | Ask the live assistant why. Show the specialist's evidence and approved migration | The assistant explains the exact caller-owned line to change |
| 58–78 s | Review the diff, approve the sandbox and rerun. Display the receipt for ₹49.00 | The same input and assertion now pass. The deployed caller remains unchanged |
| 78–95 s | Run the wrong-value control. The two tools complete but the price is ₹0.49 | A successful tool event can still be wrong by a factor of 100 |
| 95–110 s | Compare the last runs and export the regression test. Show the public repository | Any maintainer can reuse the test and check the next release |

Show actual browser footage. Label scripted tool selection, sandbox results and live inference throughout. If using cuts to remove waits, make those cuts clear. Use the entrant's own voice. Keep private settings, unrelated brands and copyrighted material out of the recording.

### What the judges can verify

| Equally weighted Stage Two criterion | Artifact to show |
|---|---|
| Technical implementation | Browser graph, actual cross-origin read, receipt-level assertions and official check output |
| Design | One readable failure, a reviewable diff, keyboard-accessible consent and an unambiguous verdict |
| Potential impact | [Documented compatibility problem](https://github.com/cognizant-ai-labs/agentic-web/issues/245), reproducible fixture and open-source test kit. Include developer feedback only if collected |
| Quality of idea | A quote that is wrong by a factor of 100 despite successful tool calls, plus a controlled before/after comparison |

### Submission checklist

- [ ] Register on [Devpost][challenge], confirm eligibility, representative and original work under the [rules][rules].
- [ ] Provide the free public site URL, conforming network JSON, browser runtime and visible interface. Keep the site and test path functional until judging ends on 18 January at 17:00 Pacific, which is 19 January 2027 at 06:30 IST.
- [ ] Write an English description covering the problem, usage, architecture, contribution, demo limitations and testing steps.
- [ ] Include at least one screenshot. Prefer three showing the failed handoff, reviewed change and rejected wrong amount.
- [ ] Upload a public YouTube video under two minutes with the entrant explaining the project personally. Include its link in the submission.
- [ ] If using Mozilla Otari, provide the account email in the submission form and one or two sentences of genuine usage feedback. Keep that email out of the public repository.
- [ ] Link the open-source code, test kit and reproducible example. Proposed license for original code is Apache-2.0. Preserve [upstream licensing][license], notices and third-party attribution. Check assets and dependencies before release.
- [ ] Repeat the name check, run the public checks, save the release commit, test every link signed out and verify submission status.

## Appendix A. Reproduce the browser experiment

This **engineering experiment** runs separately from the proposed public app. It uses two ephemeral loopback origins, a real Chrome process, the pinned upstream JavaScript runtime, its example action-bridge page and a synthetic model endpoint. It requires no model key. There is no outbound inference. In production the real assistant must use a live model and consent must be interactive.

Use a separate temporary folder with Node 22.18+, Git and Chrome. Save the JavaScript block below as `peermend-proof.mjs` in the cloned repository root. The test uses an upstream test helper available at this revision. The local name `publisher_funded` exercises the no-visitor-key request path against the test double. The test does not represent a paid inference call.

```sh
git clone https://github.com/cognizant-ai-labs/agentic-web.git peermend-experiment
cd peermend-experiment
git checkout --detach 3655714f0182f834c561b78ba012a9c604b569c1
npm install --ignore-scripts --no-save --no-package-lock playwright-core@1.66.1
node peermend-proof.mjs
```

Expected output contains four labeled rows in order, `missing`, `matched`, `declined` and `mismatch`. A failed assertion exits with an error. The code checks the four observable cases. The production adapter also needs the provenance, authorization and stale-run guards described in Section 8.

<details>
<summary>Tested JavaScript source for peermend-proof.mjs</summary>

```js
// peermend-proof.mjs — local experiment, never deploy this test router.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { FakeSites as F } from './tests/skills/agentify-website/runtime/fake_sites.mjs'

async function listen(caller) {
  const server = createServer((req, res) => {
    serve(req, res, caller).catch(err => {
      console.error(err)
      res.writeHead(500).end()
    })
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  return [server, 'http://127.0.0.1:' + server.address().port]
}

let network, amount, contacts
const [shopServer, shop] = await listen(true)
const [peerServer, peer] = await listen(false)

async function serve(req, res, caller) {
  const path = req.url
  if (!caller) contacts++
  const send = (type, body) => res.writeHead(200, {
    'Content-Type': type, 'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*'
  }).end(body)
  const json = data => send('application/json', JSON.stringify(data))
  if (path === '/') return send('text/html', '<!doctype html><body>Test</body>')
  if (path === '/favicon.ico') return res.writeHead(204).end()
  if (/^\/runtime\/(generated\/)?[a-z0-9.-]+\.m?js$/.test(path)) {
    return send('text/javascript', await readFile('skills/agentify-website' + path))
  }
  if (path === '/agent-manifest.json') {
    const m = F.manifest(caller ? 'shop' : 'quote_v2', caller ? [peer] : [], shop + '/v1')
    m.networks[0].front_man = caller ? 'dispatch' : 'courier'
    // Exercise the keyless endpoint path with an in-process test double.
    m.llm_router.publisher_funded = true
    if (!caller) m.actions = {
      version: 1, bridge: './bridge/action-bridge.html', agentTools: ['quote_fee']
    }
    return json(m)
  }
  if (path === '/links.json') return json({
    version: 1, networks: caller ? { shop: { delivery: peer + '/' + network } } : {}
  })
  const llm_config = { model_name: 'fixture-model' }
  if (caller && path === '/shop.network.json') return json(F.network({
    llm_config, link_slots: { delivery: { callers: ['dispatch'] } }
  }, [F.agent('dispatch', ['delivery'], {})]))
  if (!caller && path === '/quote_v2.network.json') return json(F.network({ llm_config }, [
    F.agent('courier', ['website_quote_fee'], {}),
    { name: 'website_quote_fee', toolbox: 'website_quote_fee' }
  ]))
  if (!caller && path === '/bridge/action-bridge.html') return send('text/html',
    await readFile('examples/guesthouse_agentified/bridge/action-bridge.html'))
  if (!caller && path === '/bridge/agent-manifest.json') return json({
    networks: [{ name: 'quote_v2' }],
    actions: { version: 1, module: './bridge-actions.js' }
  })
  if (!caller && path === '/bridge/bridge-actions.js') return send('text/javascript', `
    export function registerActions(actions) {
      actions.register({
        name: 'quote_fee', description: 'Delivery fee', effect: 'read',
        availability: 'bridge', callerOrigins: ['${shop}'],
        inputSchema: { type: 'object', properties: { zone: { type: 'string' } },
          required: ['zone'], additionalProperties: false },
        execute: ({ zone }) => ({ zone, currency: 'INR', feeMinor: ${amount} })
      })
    }`)
  if (caller && path === '/v1/chat/completions') {
    let body = ''
    for await (const chunk of req) body += chunk
    const { messages } = JSON.parse(body)
    const dispatch = messages[0].content.includes('Agent dispatch.')
    const done = messages.some(m => m.role === 'tool')
    const call = {
      index: 0, id: dispatch ? 'first' : 'second',
      function: {
        name: dispatch ? 'delivery' : 'website_quote_fee',
        arguments: JSON.stringify(dispatch ? { request: 'Price zone A' } : { zone: 'A' })
      }
    }
    const response = done ? F.reply({ content: 'done' }, 'stop')
      : F.reply({ tool_calls: [call] }, 'tool_calls')
    return send('text/event-stream', await response.text())
  }
  res.writeHead(404).end()
}

let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  console.log('Chrome', browser.version())
  for (const [name, choice, value, expected] of [
    ['quote_v1', 'allow', 4900, 'missing'],
    ['quote_v2', 'allow', 4900, 'matched'],
    ['quote_v2', 'decline', 4900, 'declined'],
    ['quote_v2', 'allow', 49, 'mismatch']
  ]) {
    network = name
    amount = value
    contacts = 0
    const page = await browser.newPage()
    await page.goto(shop)
    const { events, receipts, decisions } = await page.evaluate(async answer => {
      const { Engine, ActionRegistry } = await import('/runtime/index.js')
      const engine = new Engine({ originUrl: location.origin })
      const events = [], receipts = [], decisions = []
      engine.actions = new class extends ActionRegistry {
        async execute(...args) {
          const result = await super.execute(...args)
          for (const r of result ?? []) receipts.push([r.status, r.result])
          return result
        }
      }
      engine.onConsent = async () => { decisions.push(answer); return answer }
      for await (const event of engine.streamTurn('Price zone A')) {
        if (/^(tool\.(completed|failed)|turn.completed)$/.test(event.type)) {
          events.push([event.type, event.tool?.name ?? ''])
        }
      }
      return { events, receipts, decisions }
    }, choice)
    await page.close()
    assert.deepEqual(decisions, [choice])
    assert.equal(events.at(-1)[0], 'turn.completed')
    assert.equal(contacts === 0, expected === 'declined')
    assert.deepEqual(events.at(-2), [
      expected === 'missing' ? 'tool.failed' : 'tool.completed', 'delivery'
    ])
    if (expected === 'missing' || expected === 'declined') assert.deepEqual(receipts, [])
    else {
      assert.deepEqual(receipts, [['succeeded', { zone: 'A', currency: 'INR', feeMinor: value }]])
      assert.equal(receipts[0][1].feeMinor === 4900, expected === 'matched')
    }
    console.log(expected, contacts, JSON.stringify({ events, receipts }))
  }
} finally {
  await browser?.close()
  shopServer.close()
  peerServer.close()
}
```

</details>

## Appendix B. Source map

Research date 26 December 2026. Upstream implementation links point to the exact revision used for the experiment. The challenge and public project listings can change.

| Question | Primary reference |
|---|---|
| What must be submitted and when? | [Challenge overview][challenge] and [official rules][rules] |
| Which files and behaviors matter? | [MVP Profile 0.3][spec], especially §§2–6 |
| How do linked sites interact? | [Linking guide][linking], [engine][engine], [runner][runner] and [action transport][transport] |
| How do we observe receipts? | [Action registry][actions], [trace events][trace] and [runtime entry point][entry] |
| How do we check the submission? | [Official checker][checker], [browser test behavior][how] and [partner checker][partner] |
| What can power the live assistant? | [Provider comparison][providers] and [Otari guide][otari] |
| How can we reproduce runtime behavior locally? | [Pinned source][pin], [test helper][fake] and [bridge example][bridge] |
| Where can we compare ecosystem projects? | [Published community list][directory] and [Devpost gallery](https://cognizant-agenticweb.devpost.com/project-gallery) |

[challenge]: https://cognizant-agenticweb.devpost.com/
[rules]: https://cognizant-agenticweb.devpost.com/rules
[pin]: https://github.com/cognizant-ai-labs/agentic-web/tree/3655714f0182f834c561b78ba012a9c604b569c1
[directory]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/docs/agentic_websites.md
[spec]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/docs/worldwide_agentic_web_mvp_spec.md
[license]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/LICENSE
[partner]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website/scripts/check_partner.mjs
[checker]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/conformance/README.md
[how]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/conformance/how_it_works.md
[providers]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/docs/providers/providers.md
[otari]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/docs/providers/otari.md
[linking]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website/references/linking.md
[fake]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/tests/skills/agentify-website/runtime/fake_sites.mjs
[bridge]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/examples/guesthouse_agentified/bridge/action-bridge.html
[runtime]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website/runtime/README.md
[engine]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website/runtime/engine.js
[actions]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website/runtime/actions.js
[transport]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website/runtime/action-transport.js
[entry]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website/runtime/index.js
[runner]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website/runtime/runner.js
[trace]: https://github.com/cognizant-ai-labs/agentic-web/blob/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website/runtime/trace.js
