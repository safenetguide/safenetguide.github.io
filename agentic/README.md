# MRDX Ad Studio — an open agentic website

The MRDX Ad Studio site with an assistant built into the page. The site shows four
video ad packages, works out the price for one or more videos, and takes a short brief.
The assistant runs in the visitor's browser, uses the visitor's own LLM API key, answers
from the site's real data and calls the site's own functions to quote a price and
prepare the brief email. It is plain HTML, CSS and JavaScript modules with no build step and no server.

Made for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) by
following the `agentify-website` skill in
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web).

## Run it locally

From the folder that holds this README, with Node.js 22 or newer:

```shell
node skills/agentify-website/scripts/serve_site.mjs . --port 8090
```

`serve_site.mjs` is in the `agentify-website` skill folder of the agentic-web repository;
point the command at this folder. Then open the address it prints. The server sends the
CORS header on the public files, so other agent sites can call this one. Use the server
rather than opening `index.html` from disk: browsers do not run JavaScript modules from
`file://` pages.

## Try it

1. Read the four packages: a 15-second ad, a 30-second ad, a UGC-style ad and a logo animation.
2. Under **Get a price**, choose a package and how many videos, then select **Calculate**.
3. Under **Prepare a brief**, fill in your name, email and package, then select **Prepare the
   brief email**. You get a request code and an email draft. Your email app opens with it,
   or you copy it with the button. The site prepares the draft and sends nothing: you send
   it from your own email app.
4. Under **Ask MRDX Ad Studio**, open **⚙ AI model settings**, paste your own
   [Otari](https://otari.ai) API key or select **Connect with Otari**, then select
   **Save and start**. The site uses hosted Otari (`https://api.otari.ai/api/v1`) with
   `alibaba/qwen3.8-flash` by default. Then ask, for example, "How much for three UGC-style
   videos?" or "Prepare a brief for two 15-second ads for my coffee brand. My name is Sam Lee
   and my email is sam@example.com." The browser asks you to confirm before the draft is prepared.
5. When you are done, select **Delete setup** under **Advanced settings (optional)** and
   close the tab: the tab keeps using the key until it is closed.

The assistant sends the visitor's messages, and the page data it reads, to the LLM
provider the visitor chooses. Nothing else leaves the page.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page: packages, the price calculator, the brief form, the assistant section |
| `styles.css` | The site's styles, including the assistant's layout and colors |
| `script.js` | The page object (`App`), which the page's forms and the assistant share |
| `site-actions.js` | The site's operations as agent tools: `get_studio_state`, `get_quote`, `submit_brief` |
| `site.js` | Mounts the assistant and writes the confirmation dialog for a brief |
| `mrdx_ad_studio.hocon` | The agent network, the source of truth for the built network |
| `mrdx_ad_studio.network.json` | The built network the browser runtime reads (generated) |
| `agent-manifest.json` | The public manifest: networks, actions, theme, linking |
| `agent-mcp.json`, `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json` | Discovery files (generated) |
| `links.json` | The networks this site publishes to other agent sites |
| `bridge/` | The action bridge and manifest other agent sites load (generated) |
| `runtime/` | The browser runtime, copied unchanged from the agentify-website skill |
| `tests/` | Node tests for the network, the actions and the dialog |

Rebuild the network after changing the `.hocon` or the manifest, from this folder:

```shell
node skills/agentify-website/scripts/build_network.mjs mrdx_ad_studio.hocon --manifest agent-manifest.json
node skills/agentify-website/scripts/build_network.mjs mrdx_ad_studio.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
```

Never edit `mrdx_ad_studio.network.json`, `agent-mcp.json`, the two `.well-known` files or
`bridge/action-bridge.html` by hand: change the `.hocon` or the manifest and rebuild.

## The agent network

One agent, `mrdx_assistant`, with three website tools:

| Tool | Effect | What it does |
| --- | --- | --- |
| `website_get_studio_state` | read | The packages with their ids, lengths and prices, the last quote and brief, the page's own sentences, the page version |
| `website_get_quote` | read | The unit price, quantity and total for one package, through the page's own calculator |
| `website_submit_brief` | irreversible | Prepares a brief email draft on the page and returns a request code. Nothing is sent by the site; the visitor reviews and sends the draft from their own email app. |

The network URL is this folder plus the network name: `mrdx_ad_studio` (for example
`https://thesafenetguide.com/agentic/mrdx_ad_studio`). Another agent site that calls it
gets one read, shared through `bridge/bridge-actions.js` with every site: the public
packages and prices, which this site's page shows anyway. It never gets a visitor's quote
or brief, and it gets no write; its assistant points the visitor to this site's page to
prepare a brief.

## What the assistant can and cannot do

It answers what each package is, what it is best for and what it costs, works out a total
for one or more videos, and prepares a brief email with a name, an email, a package, a
quantity and optional brand, link and notes. The draft is shown on the page and opens in the
visitor's own email app; the site itself sends nothing. It declines payment, deposits,
discount codes, custom packages, delivery dates, changing a package, and tracking, changing
or cancelling a brief once the visitor has sent it.

## Limits

- Static hosting only, with a patched copy of nsdeploy's browser runtime.
- The LLM provider the visitor picks must allow browser calls (CORS). Otari does.
- The network file, including its instructions, is public.
- A brief lives in the browser tab: refreshing the page clears it. The site prepares an
  email draft and sends nothing, and no payment is collected.
