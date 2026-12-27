# PeerMend

[Open PeerMend](https://peermend.priy-anshugupta.workers.dev/) · [Dashboard](https://peermend.priy-anshugupta.workers.dev/#/dashboard) · [Try the Playground](https://peermend.priy-anshugupta.workers.dev/?demo) · [Public manifest](https://peermend.priy-anshugupta.workers.dev/agent-manifest.json)

**Try the repair in a minute.** Open the Playground, select **Run test** and approve the read. Inspect the missing network, then select **Review repair** and **Try in sandbox**. Approve the replay and check the receipt. **Test wrong amount** shows how a completed action can still fail verification.

The hosted app uses a separate [peer site](https://peermend-peer.priy-anshugupta.workers.dev/). The guided Playground runs with scripted model responses by default. To use a live model choose **Settings → Cloudflare Workers AI**. On the hosted site, questions sent to the homepage assistant and optional live inference use the site's Workers AI allocation. Avoid sensitive inputs. Check results and registry entries remain in your browser.

PeerMend checks how one Open Agentic Web network connects to another. Enter your own network URLs to inspect the published handoff, compare a proposed link change in memory, or verify an action receipt supplied by your staging caller.

[Product requirements](PRD.md) · [Daylight preview](docs/workbench.png) · [Graphite preview](docs/graphite.png)

![PeerMend homepage](docs/home.png)

## Release guide

[Verification and deployment](docs/RELEASE.md) · [Submission draft](docs/DEVPOST.md) · [Architecture and privacy](docs/ARCHITECTURE.md)

The Playground keeps its own history. Use **Scenarios** for local publishing, retail and travel fixtures. Every case goes through the same connection checker used in the workbench. Use the delivery flow for an actual browser action across two controlled origins.

## Start locally

Use Node 22.18 or later. For a fresh checkout, use `npm ci --legacy-peer-deps`.

```sh
npm run dev
```

Open [PeerMend](http://127.0.0.1:5173/). One Node process serves two loopback origins. The second origin is reserved for the optional demo. To test the production bundle locally, stop the dev process and run `npm run build` followed by `npm start`. The Node server supplies the manifests, peer bridge and test model routes. Serving only the static `dist` folder will omit those routes.

**Local mode is the default.** The workspace reads only the public files you approve. In the demo, scripted responses select tools while the actual Cognizant runtime executes their calls. Guided answers are rule-based. The example, tests, fonts and animated SVG terrain need no paid API or cloud account. The Inspector makes public read requests only after approval.

**Local AI** in the Node build uses an installed Ollama model, qwen3:1.7b, through a loopback-only service. The homepage question box uses local AI when submitted. For the workspace or Playground, enable local AI in model settings for the current session. No keys, automatic model downloads or cloud inference. The browser runtime uses a coordinator with discovery, diagnosis, repair and verification tools. Deterministic checks and receipts decide whether a repair passes, regardless of the model’s reply.

## Workspace

Start in the [Dashboard](http://127.0.0.1:5173/#/dashboard) or go directly to the [Workbench](http://127.0.0.1:5173/#/workbench). Register reusable URLs in Agent registry. Saving a URL does not contact it. Open Diagnosis to view the first failed step, Repair center to review eligible fixes and Execution traces to filter prior results.

Monitoring repeats one approved public check every 1, 5, 15 or 30 minutes. New checks pause in hidden tabs. Reloading or leaving the workspace stops the schedule. A regression compares the latest two published checks for a caller, peer and link name. Dashboard counts use the newest published check per connection. Average check time is the sum of recorded step times averaged across retained published runs. Previews never count toward connection health.

![PeerMend dashboard](docs/dashboard.png)

## Test your own integration

1. Enter independent HTTPS network references for the caller and intended peer. The last path segment must name a published network. Supply the slot from the caller’s links.json when the caller has multiple named dependencies.
2. Choose **Test connection**, review the destinations and approve the public read. The workbench checks the two front agents, the links declared on the caller's graph and the resolved binding. Remote artifacts must be CORS-readable, within the size limit and on each corresponding origin. The checker does not execute third-party code.
3. When a named binding is stale on the same peer origin, confirm the intended URL, then choose **Review repair**. PeerMend re-reads both networks, checks for changes since review and tests the substitution on a copy. The downloaded JSON patch contains a precondition. Apply it in your own change-review process.
4. Use **Execution traces** to reopen previous results. **Link matched** is a static configuration check. Collect business evidence separately.

### Capture a read from a staging caller

Copy [the browser adapter](public/peermend.js) to a caller you control. Pass its existing Cognizant Engine instance before the test turn. Select only non-sensitive fields. The adapter leaves consent, authorization and action execution with the original engine.

```js
import { observeRead } from './peermend.js'
const stop = observeRead(engine, {
  caller: 'https://editor.example/agents/newsroom',
  peer: 'https://words.example/translation',
  action: 'language_count',
  project: result => ({ count: result.count }),
  onReceipt: row => console.log(JSON.stringify(row))
})
// After your usual authorized test turn, call stop() to remove the observer.
```

Open **Check receipt**, enter the action name and independent expected result, then paste the receipt JSON or load it from a file. PeerMend checks network identity against the URLs in the form when present and compares the entire projected JSON locally. A saved receipt is user-supplied evidence. Re-run on a trusted caller for independent verification.

## Optional demo

1. Choose **Playground** or visit [the separate sandbox](http://127.0.0.1:5173/?demo). Choose **Run test** and allow the read to reproduce it, or choose **Review repair** to test the original and proposed configurations in sequence.
2. Inspect the exact link change, choose **Try in sandbox**, then **Allow and run**. The caller and peer remain distinct. This does not edit the deployed site or create orders.
3. A verified repair must return a new successful receipt for ₹49.00. Download the link patch via **Export** after a verified comparison. The standalone repaired scenario can pass without proving a before/after repair.
4. Choose **Test wrong amount**. The courier returns 49 paise and the result should fail. Look at **Receipt** and **Raw JSON**.
5. **Run history** can reopen prior runs, pin a successful baseline or clear local records. **Inspector** checks public files only. Paste an HTTPS network reference ending with a network name.

The moon or sun changes theme. Pause motion from the diagram header. Reduced-motion preferences disable the animation. All fonts and graphics are served locally.

## Tests

See [release validation](docs/VALIDATION.md) for the live-model results, reproducible checks and limitations. The [usability worksheet](docs/USABILITY.md) is for independent testing.

Start the server in another terminal for browser tests. They use an installed Chrome via Playwright Core. Set `BROWSER=msedge` to use Edge. Use `BASE_URL` to target another local deployment.

```sh
npm test
npm run check:cloudflare
npm run test:edge
npm run test:workspace
npm run test:console
npm run test:ui
npm run test:browser
npm run test:delegation
npm run test:repeat
npm run peermend -- fixtures/zone-a.json candidate
```

- Unit tests check the verdict, guarded change and comparison rules.
- The UI suite checks navigation, scrolling, dialogs and responsive layouts at seven viewport sizes. Set `UI_SHOTS=review` to save desktop and phone previews in `test-results/review`.
- The browser suite exercises consent, a sandbox repair, patch download, a wrong amount, history, inspector restrictions, guided help and layout widths.
- The delegation suite intercepts the local chat endpoint with test responses. It checks diagnosis and repair delegation, the two handoff agents and network isolation. The console suite tests the homepage, registry, scheduled checks, filtering, preview separation and ten routes at six widths.
- The repeat suite blocks external HTTP requests and runs 20 rounds by default. Set `ROUNDS` for shorter runs.
- The CLI requires a matching exported fixture contract and an authorized local pair. Choosing `before` or `wrong` instead of `candidate` deliberately fails. The exit code is 0 for a pass, 1 for a failed assertion and 2 for an incomplete or unsupported run. Invoking it authorizes the synthetic test read.

## Where to extend

| File | Purpose |
| --- | --- |
| `services/protocol.mjs` | Public manifest and network responses, fixed script endpoint and restricted peer bridge |
| `public/probe.js` | Per-run browser engine and receipt adapter. Observe a single allowed read, preserve the runtime's argument checks, and stop on unexpected destinations |
| `src/core.ts` | Contract, guarded link change, XState transitions, result checks and live assistant |
| `src/Workspace.tsx` and `src/pair.ts` | Generic connection workflow, evidence collection, local patch validation and history |
| `src/Home.tsx` and `src/Console.tsx` | Homepage, shared navigation, registry, dashboard, monitoring, diagnosis, repair queue, SDK and preferences |
| `services/ollama.mjs` | Local chat and model status |
| `src/site.tsx` and `src/main.tsx` | Route selection and isolated Playground lifecycle |
| `src/Workbench.tsx` and `src/Terrain.tsx` | Evidence, assistant, animated handoff and timing chart |
| `tests/` | Verification scripts and local test doubles |

The optional demonstration and its CLI use a fixed synthetic read. The default workspace supports independent network names and caller-supplied evidence.

## Scope and attribution

This version supports local operation and separate Cloudflare Workers for the caller and partner. See the [public test report](docs/conformance-public.txt) for the scripted conformance run. Monitoring stops when the workspace closes. For third-party websites the workbench checks public JSON, and action evidence comes from the caller's staging adapter. The Playground executes the controlled read.

The browser runtime in `public/runtime` is copied unchanged from [Cognizant AI Lab's agentic-web repository](https://github.com/cognizant-ai-labs/agentic-web/tree/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website/runtime) under Apache 2.0. See [LICENSE](LICENSE) and [upstream notes](public/runtime/README.md). The interface uses Geist and Geist Mono via Fontsource and Lucide icons. The animated contour field and brand marks are original SVG graphics.

Design references included [Denis Turbin's workflow canvas](https://dribbble.com/shots/27877322-Web-App-Design-Automation-Workflow-Builder) for connection readability and [Purrweb's observability dashboard](https://dribbble.com/shots/27684826-Observability-Platform-Dashboard-UI-Design) for incident context and timing. The [network analytics interface](https://dribbble.com/shots/27318419-Network-Requests-Analytics-Dashboard-UI-Design-for-Developers) informed the metric layout. No Dribbble assets are embedded. Original video and poster artwork are bundled in public/art. The optional offline generator in tools/render_motion.py uses Python, NumPy, OpenCV and imageio-ffmpeg.
