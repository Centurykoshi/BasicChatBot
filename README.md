# Century’s GPT

A small browser chat prototype with a dark interface, a multiline message composer, and a loading animation. It is designed to show responses in the reading area above the composer, with code blocks styled by Prism.

## Explore the interface

![Local chat preview: Century’s GPT sidebar heading (1) and a sample draft in the composer (2). No conversation or model response is shown.](docs/images/guide.jpg)

1. **Find the chat workspace.** The sidebar identifies the app. The large area beside it is where the conversation would appear; it starts empty.
2. **Draft a message.** Click the field at the bottom and type. **Shift+Enter** adds a line. **Enter** is wired to submit the message and invoke the Gemini integration. In the UI-only preview, leave it as a draft.

This local Chromium screenshot shows a typed draft only. No prompt was sent, and no model output was generated or mocked.

## Preview locally

With Python 3 installed, run this from the repository root:

```sh
python -m http.server 8000 --directory public
```

Visit [http://localhost:8000](http://localhost:8000) to browse the frontend. The repository also has an Express static-server example in `server.js`; the static preview above does not require it.

## Model integration

The checked-in frontend does not include a configured API credential. Do not paste a secret key into `public/script1.js` or commit one: a browser-delivered key would be visible to visitors. Before enabling live chat, route model requests through a backend that keeps the credential server-side. No live replies are needed to preview the UI.
