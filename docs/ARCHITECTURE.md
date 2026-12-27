# Architecture and privacy

## Runtime boundaries

```mermaid
flowchart TD
  User[Developer] --> Browser[React workbench]
  Browser -->|Approved public reads| Files[Caller and peer JSON]
  Browser --> Checks[Policy, graph and link checks]
  Checks -->|Reviewed copy| Preview[Guarded JSON Patch]
  Checks --> History[(Browser history)]
  Browser --> Lead[Case lead]
  Lead --> Specialists[Discovery · diagnosis · repair · verification]
  Specialists --> Evidence[Read-only evidence tools]
  Lead --> Router[Same-origin inference endpoint]
  Router -->|Local server| Ollama[Local Qwen]
  Router -->|Optional hosted binding| AI[Workers AI]
  Browser -->|Playground consent| Frame[Disposable browser caller]
  Frame -->|Authorized read| Bridge[Second origin action bridge]
  Bridge --> Receipt[Result assertion]
```

The system uses one inference backend per environment. No automatic fallback to a different provider is implemented. Guided help and the scripted Playground are explicit alternatives. The root network is described by the manifest, network JSON and links generated in services/protocol.mjs.

## Repair sequence

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant PM as PeerMend
  participant C as Caller
  participant P as Peer
  Dev->>PM: Approve read of both networks
  PM->>C: Read manifest, graph and link
  PM->>P: Read manifest and graph
  PM->>Dev: Show first divergence and proposed diff
  Dev->>PM: Approve preview and fresh read
  PM->>C: Recheck source
  PM->>P: Recheck destination
  alt Source changed
    PM->>Dev: Stop and require new review
  else Same evidence
    PM->>PM: Apply replacement to an in-memory copy
    PM->>Dev: Export patch with a test operation
  end
```

## Coverage and trust

- Registry entries and appearance preferences use local storage. Reports use IndexedDB. At most 20 recent checks per history are retained, with a seven-day age filter on load and save. Browser data can be cleared. The Playground has separate storage.
- Registration saves a URL without contacting it. Public reads require approval, omit credentials, reject redirects and accept at most 512 KB per resource. The browser enforces CORS. The URL filter rejects common local addresses but cannot prove a hostname resolves to a public IP. Only inspect sites you trust.
- Reads are limited to configuration for arbitrary networks. A locally imported receipt is user-supplied evidence. The adapter on a staging caller captures selected successful read results. Treat reports as potentially sensitive before sharing them.
- In the Playground the controlled bridge checks the requesting origin. A separate caller limits the allowed action, arguments and number of calls. Receipt and regression assertions do not depend on a model’s opinion.
- Optional hosted assistant prompts and selected evidence go to Cloudflare. No agent can deploy a patch or approve a read. The hosted endpoint accepts a fixed model and allowed tools, bounds payloads and output, and uses a per-isolate request throttle. This throttle is best effort. The Workers Free account quota is the cost boundary.
- Leave hosted AI off when account status is unknown. Do not connect billing, fallback providers or a paid subscription. No background monitoring service, shared cloud database or authenticated team account is required.
