# PeerMend validation · 27 December 2026

## Public checks

The [public root](https://peermend.priy-anshugupta.workers.dev/) passed the [Cognizant checker](conformance-public.txt) including P2, the real model request. The other model turns in that checker use scripted responses. The [checker documentation](https://github.com/cognizant-ai-labs/agentic-web/blob/main/conformance/README.md) explains that distinction. The checker does not determine competition results.

After deploying the updated browser code and diagnostic instructions, a signed-out Chrome run on Workers AI reproduced the missing network, verified a ₹49.00 receipt after review and rejected ₹0.49. The three attempts took 6.26, 12.32 and 16.07 seconds. The hosted model was Gemma 4 26B A4B IT.

## Reliability and performance

These measurements preceded the final browser update, which overlaps first-party file loading with initialization of the isolated frame. Durations exclude time waiting for user approval. Each benchmark uses a single browser session and 20 repaired-link attempts including the reviewed replay. Individual network conditions and concurrent tests affect the figures.

| Mode | Correct receipts | 95th percentile |
|---|---:|---:|
| Local Qwen 3 1.7B | 20/20 | 19.62 s |
| Hosted Workers AI | 20/20 | 44.49 s |
| Hosted scripted responses | 19/20 | 16.44 s |

One scripted request timed out with an unknown outcome. It did not pass. The hosted measurements missed the internal targets of five seconds scripted and 25 seconds live. The final smoke test is a separate sample. It cannot establish a new percentile. The model never decides whether the receipt matches.

## Compatibility

- The homepage, ten workspace routes and Playground passed the UI suite across seven viewport sizes in Chrome 159, Firefox 162 and Playwright WebKit 27.2. WebKit here runs on Windows. No physical Safari device was tested.
- The original, corrected, wrong-amount and refusal paths passed on all three engines with local scripted inference. The earlier 20-round Chrome run covered 80 fresh contexts.
- The deployed workbench matched three real links between the guesthouse, harbor tours and restaurant sites in [Cognizant’s Marrow Point deployment](https://github.com/cognizant-ai-labs/agentic-web/blob/main/examples/marrow_point_deployment.md). Each pair required four public JSON reads. No bookings, orders or third-party actions were executed.
- On the controlled staging pair the adapter returned one projected receipt, detached and passed the positive and negative UI checks. A separate maintainer has not tried installing it. No human usability feedback has been collected. Use the [worksheet](USABILITY.md).
- The 2×2 local browser matrix found both stale bindings and both matching bindings. Previews left the fixtures intact. Unit, simulated Worker and intercepted provider tests also passed.

## Diagnostic evaluation

A separate [classification harness](../tests/diagnosis.mjs) submitted 24 synthetic incidents to the hosted model without action tools. An initial combined classification and recommendation prompt scored 12/24 and sometimes suggested review without a mapping. The app now checks candidate availability and filters unsupported evidence references. The harness separates category prediction from the application’s mapping policy. An intermediate hosted prompt scored 21/24. The final tuned prompt scored 24/24 on the same cases with 24 matching evidence IDs. The rule allowed review on the single mapped case and withheld it on all 23 others. See [raw benchmark results](quality-results.txt).

The cases informed prompt tuning. These results measure a fixed test set and a dedicated classification prompt. They do not measure the accuracy of arbitrary free-form conversations. The smaller local Qwen model scored 12/24 on an earlier classification prompt. Always use the actual recorded evidence and manual review.

A clean install from the lockfile with the offline npm cache rebuilt the app. The CLI returned exit 0 for the corrected contract and exit 1 for both the wrong amount and missing network on alternate loopback ports.

## Reproduction

After building and starting the local server as described in the [README](../README.md), run the following in a separate terminal. The matrix exits nonzero on a failed assertion and prints JSON lines suitable for a local CI log.

```sh
npm test
npm run test:matrix
npm run test:adapter
npm run test:handoff
npm run test:ui
npm run test:repeat
```

For Firefox or WebKit install the Playwright engine and set `BROWSER` to `firefox` or `webkit` before the UI and repeat suites. Set `ROUNDS=1` for a short repeat check. The external suite `npm run test:external` reads only the documented example hosts and the app. The two model benchmarks require a ready local Qwen installation by default.

```sh
npm run test:handoff -- --live
npm run test:diagnosis
```

To reproduce the 20 positive handoffs, set `ROUNDS=20`. The live hosted benchmark requires explicitly setting the deployed `BASE_URL` and confirming `PM_WORKERS_FREE=confirmed` after checking the plan. It consumes real inference allocation. No live benchmark is part of the default test command. Never run against a paid plan for a free-only test.
