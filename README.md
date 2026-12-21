# Century’s GPT

**[Try the keyless chat demo](https://basicchatbot-demo.vercel.app/)**

A small chat playground with built-in examples. **Local demo** is the default: it uses labeled, prepared replies, not a live AI model. Demo messages stay in the page and reset when you reload.

![Local chatbot running with numbered callouts: 1 marks the demo mode badge, 2 marks the example buttons, and 3 marks the message composer.](docs/images/demo.webp)

1. **Local demo** identifies prepared replies. No provider is contacted.
2. An **example button** fills the composer without sending a message.
3. Use the **composer** to edit or send it. The two prepared replies shown were captured in a real local Chromium session.

## Try the demo

Run this from the repository root with Node.js 20 or newer:

```sh
npm start
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Pick a sample to fill the composer, then click **Send** or press **Enter**. **Shift+Enter** adds a new line. Try the JavaScript example for a multiline prepared reply. **How this chat works** explains the current mode.

You can also preview the keyless frontend with Python 3:

```sh
python -m http.server 8000 --directory public --bind 127.0.0.1
```

<details><summary>Original chat prototype screenshot</summary>

![Earlier chat prototype: Century’s GPT heading and a sample draft in the composer.](docs/images/guide.jpg)

This is an older local screenshot of a typed draft, not the current chat playground.

</details>

## Deploy the keyless demo

Import the repository in Vercel using the repository root as Root Directory. The checked-in `vercel.json` selects **Other**, skips dependency installation and the build command, and publishes only `public/`. Do not add a Gemini key or model to the Vercel environment. The static site has no chat API and makes no network request when submitting a demo message. The Node server and optional provider adapter remain outside the deployed output.

## Optional live chat, for local development only

Set `GEMINI_API_KEY` and `GEMINI_MODEL` in the server process environment, then start the Node server. Use a model name available to your account; see [Google’s Gemini API documentation](https://ai.google.dev/gemini-api/docs). Do not put a key in a file under `public/` or commit it to Git.

The browser defaults to the keyless demo even when live chat is available. Expand **How this chat works** and explicitly turn on **Send through configured Gemini model** to use it. A live request sends the current message to Google, not the full conversation. Requests are handled by the loopback Node server; never forward this server through a public tunnel or expose a configured personal Gemini key as a public chat backend.

Run `npm test` for the local route tests. Provider behavior is stubbed there: the tests never send a prompt off-device.
