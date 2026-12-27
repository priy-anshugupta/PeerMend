# PeerMend

[Live project](https://peermend.priy-anshugupta.workers.dev/) · [Interactive Playground](https://peermend.priy-anshugupta.workers.dev/?demo) · [Open-source code](https://github.com/priy-anshugupta/PeerMend)

**Tagline**  
Catch broken agent handoffs, test a repair in isolation and verify the result before deploying.

## Inspiration

A website updates its agent network. Another site still calls the old name. A developer gets a vague error, sees two healthy websites, and has to figure out which side changed. Even worse, a call can finish successfully while returning the wrong value. We wanted a way to distinguish those failures from the browser.

## What it does

PeerMend helps developers check how two Open Agentic Web networks connect. Give it a caller and its intended peer, approve a read, and follow each check from the manifest to the link. The workbench identifies the first failure and explains which evidence supports that conclusion.

When the caller has a stale link on the intended peer’s origin, PeerMend proposes a one-line correction. Review the change and it rechecks the source files before testing a local copy. A JSON Patch export checks the old value before replacing it.

The Playground goes a step further. A controlled caller requests a delivery quote across origins. After a repair, a real action receipt must match the independent expectation of ₹49.00. Switch the provider to the wrong-amount case and the call succeeds but the test fails. For a team’s own staging site, a reusable JavaScript adapter collects selected read results for comparison.

## How we built it

React and TypeScript provide the workbench. Cognizant’s browser runtime loads the network descriptions and handles agent delegation. A case lead can delegate to discovery, diagnosis, repair planning and verification specialists. They read evidence through six registered actions. The test verdict comes from deterministic assertions. XState manages review and consent, and IndexedDB keeps recent traces on the device.

The published site runs on two Cloudflare Workers with separate origins. The live assistant uses Workers AI. Developers can also run the app locally with Ollama. The scripted Playground supplies reproducible model responses while exercising the browser runtime and cross-origin action bridge. Its traces are separate from user data.

## Challenges and lessons

We had to distinguish a stale link from a policy denial, detect a change between review and replay, and handle amounts stored in minor currency units. During testing a model described 4,900 paise as 4,900 rupees. Passing the formatted amount to the model fixed the explanation. The test always compared the original integer receipt.

## What’s next

Support more independently deployed partners and share additional regression contracts with maintainers. The current monitor runs while the workspace tab is visible.

## Built with

TypeScript, React, Vite, Cognizant Agentic Web runtime, XState, Ajv, IndexedDB, Node.js, Ollama, Playwright and Cloudflare Workers.

## Judge walkthrough

1. Open the public site and choose **Try playground**. The initial trace is labeled as an example. Leave guided mode enabled for a reproducible run.
2. Select **Run test** and approve the synthetic read. The old network name fails.
3. Choose **Review repair**, **Try in sandbox** and **Allow and run**. Inspect the receipt and use **Export** to download the tested patch.
4. Choose **Test wrong amount** and approve. Check the mismatch between ₹0.49 and ₹49.00.
5. Choose **Scenarios** for a different domain or fault. Exit to the dashboard to see the separation between test fixtures and your workspace.

## Submission preparation

Keep this section out of the public description. Attach [the failed handoff](failure.png), [review](review.png), [the verified repair](verified.png) and [the mismatched receipt](negative-control.png). Include the project and source links above, add the public YouTube link and identify the model mode shown in the video.

## Recording script · aim for 100–110 seconds

**0–15 seconds · Homepage**

“My project is PeerMend. When an agent hands work to another website, a small change can break the connection. Even if the call succeeds, the result can still be wrong. I’ll show you both problems.”

**15–35 seconds · Playground and execution trace**

“I’m using a controlled Playground with scripted model responses. The browser runs the real agent network. I approve one read. The caller asks for a network that the other site no longer publishes. Here’s the exact step where the handoff stops.”

**35–60 seconds · Review and replay**

“PeerMend proposes a change to one link. The destination stays on the same host. I can inspect the old and new values before testing the change in an isolated caller. The original site stays untouched.”

**60–82 seconds · Receipt and wrong amount**

“The new receipt matches forty-nine rupees. Now I’ll try the wrong amount. The action still succeeds, but it returns just forty-nine paise. PeerMend rejects the result because the receipt fails the contract.”

**82–108 seconds · Workspace and reusable tools**

“Your own agents go into a separate workspace. You can inspect public definitions, compare checks over time, and use the adapter to capture selected results from a staging site you control. The assistant explains the evidence. The checks decide whether the repair worked. Your team decides what to deploy.”

Record in your own voice, show the running product in a browser, avoid unlicensed material and keep the final video under two minutes. See the [official entry requirements](https://cognizant-agenticweb.devpost.com/rules).
