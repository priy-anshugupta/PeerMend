# PeerMend release report

## Public verification

- [Production site](https://peermend.priy-anshugupta.workers.dev/) and [peer](https://peermend-peer.priy-anshugupta.workers.dev/) on separate Cloudflare Workers.
- [Official public site checker](conformance-public.txt) passed including the real model request. See [the detailed results and limits](VALIDATION.md). [Cognizant partner validation](partner-public.txt) confirmed the caller can use the peer network.
- In a separate Chrome test, the public assistant answered a setup question using Workers AI. With live inference selected in the Playground, the caller reproduced the missing network and then called the repaired peer. The peer invoked its read tool, and PeerMend verified the matching receipt for 4,900 paise.
- Browser checks on the deployed site covered consent refusal, the wrong-amount case, export, history, monitoring, registry management, ten workspace routes and six viewport sizes. The unrelated third-party network fixtures in the workspace suite were intercepted by the test harness.
- The application uses the Workers Free account's allowance. The browser does not need an API key. Quota exhaustion can interrupt the live assistant. Guided help and scripted replay remain independent of inference.

## Verified locally

| Check | Result | Scope |
| --- | --- | --- |
| TypeScript and Vite | Pass | Production browser bundle |
| Vitest | 21 passed | Contract, assertions and repairs |
| Console | Pass | 10 routes × 6 widths, video, registry, monitoring, regression, export and isolation |
| Connection workbench | Pass | Approvals, link repair, changed files, receipt comparison, history |
| Playground | Pass | Scenarios, original fault, reviewed repair, incorrect amount, refusal and export |
| Agent delegation | Pass | Browser tool calls with an intercepted model |
| Worker entry points | Pass | Two intercepted HTTPS origins with no external network and a simulated model |
| Wrangler | Pass | Two dry-run bundles, no publishing |
| Fresh browser repetitions | Pass | 20 Chrome rounds and a four-case round each in WebKit and Firefox |
| Cognizant checker | [Scripted pass](conformance-local.txt) | Local HTTP with an HTTPS warning. No real-model call by the checker |

The shot set includes the [homepage](home.png), [dashboard](dashboard.png), [workbench](workbench.png), [dark theme](graphite.png), [original failure](failure.png), [review](review.png), [verified repair](verified.png) and [incorrect result](negative-control.png). The last four show the Playground’s synthetic contract.

## Local reproduction

Install Node 22.18 or later and Chrome. Run `npm ci --legacy-peer-deps`, then `npm run build` and `npm start`. In another terminal use the commands in the [README](../README.md). For the official test, run this from the Cognizant repository with the local app on port 5173.

```sh
node conformance/check_site.mjs http://127.0.0.1:5173/ --local-site --scripted-only
```

The saved checker output used port 15173 for an isolated release test. The script invokes read-only tools on the first-party site. No provider key is needed for scripted mode.

## Redeployment

Deployment requires the owner’s authorized account and the intended workers.dev subdomain. Do not enable billing or change the account plan.

1. Verify **Workers Free** on the intended account. Check [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) and [Workers AI limits](https://developers.cloudflare.com/workers-ai/platform/pricing/). The account plan enforces the free allowance. The build flag records operator confirmation only and does not query billing. If the account changes plans, remove the AI binding before any further inference.
2. Authenticate using the installed Wrangler CLI through the account owner's browser. Check the target with `npx wrangler whoami`. Confirm that the two Worker names are available or already belong to this project. Do not overwrite unrelated services.
3. Supply the label between the Worker name and workers.dev as `PM_WORKERS_SUBDOMAIN`, and set `PM_WORKERS_FREE` to `confirmed` only after plan verification. Hosted AI is off by default. The optional setting `PM_ENABLE_AI=yes` binds Workers AI for the main site. This uses the account's free allowance when a user submits a question or opts into live mode. The peer never receives a model binding.
4. Run `npm run check:cloudflare` for a local dry run. Run `npm run publish:cloudflare` only with publication authorization. The tooling builds the peer first and the caller second. Both use the same protocol and fixed HTTPS origins. Credentials and generated config stay out of Git.
5. From a fresh signed-out browser, verify both sites and the public manifest, network, links, runtime and bridge files. Run the [walkthrough](DEVPOST.md). Verify the receipt and the refusal case independently. Check the public assistant with real inference only within a verified free allocation. Run the official checker against the final public root and confirm whether its real-model stage was exercised. Never supply paid credentials.
6. Update the [source repository](https://github.com/priy-anshugupta/PeerMend) with the tested release. Keep the site available through judging, submit the public URL and screenshots, and add an entrant-narrated public YouTube demonstration of less than two minutes. Verify the submitted status on Devpost.

## Operational limits

The browser runs one recurring connection check at a time while the workspace tab is visible. Leaving the workspace ends monitoring. The registry lives in this browser. The initial agent handoff is an example only inside the Playground. The workbench checks third-party configuration and compares supplied receipts. It never deploys a repair to an external site.

See the [architecture and privacy notes](ARCHITECTURE.md) for what leaves the browser.
