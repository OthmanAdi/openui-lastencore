# Last Encore

A concert exit planner for fictional Gatehouse Hall. Choose the 23:11 train or 23:18 bus, add the coat queue, step-free detour or boarding buffer, then issue and print a departure pass. Each route starts with a 14-minute walk to North Quay Interchange. The fallback shuttle departs the same stop at 23:48.

## Run

Use Node 22.12+ or 24+. Run `npm ci`, then `npm run dev`. For a static relative-path build run `npm run build` and serve `dist/`. Run `npm test` for arithmetic and schedule boundaries. Run `npm run test:browser` after building to exercise the production UI with local Microsoft Edge and save desktop/mobile screenshots to `proof/`. Set `BROWSER_CHANNEL=chrome` to use an installed Chrome.

## Generated UI and provenance

Two raw responses from a local Ollama qwen2.5:3b run live in `captures/`, with model ID, timestamp and complete request. Each emits OpenUI Lang selecting a typed pass component, section order and heading. The browser passes the original response into the installed `@openuidev/react-lang` Renderer. React context binds calculated departures and interactive controls to the resulting components. Trips, music, route artwork and allowances are original fictional data. The checkboxes and deadlines are deterministic. Static visits replay recorded programs without a model call or API key. Regenerate with `npm run capture` using Ollama on localhost port 11434. Set CAPTURE_MODEL to use another installed model. The script rejects malformed structures.

The selected layout describes an earlier train or an encore-focused bus journey. Both model captures selected the same field order. The original component names and headings differ. Font files ship locally under the Barlow Condensed package's SIL Open Font License.


## Plan your own ride

Open **Plan my last ride** and enter the operator’s departure time and the walk from the venue exit to the departure point. The optional coat collection, step-free exit, and boarding buffer are fixed estimates you can add to the walk. The result marks a leave-by time on the preceding day when the walk crosses midnight. Print the result to take it with you.

The preset show, route, and shuttle are fictional. The custom calculation uses the times you supply. [OVO Arena Wembley’s FAQs](https://www.ovoarena.co.uk/faqs) explain why visitors should plan their journeys around the advertised event and curfew times and why individual stage times may change.
