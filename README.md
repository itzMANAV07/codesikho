<div align="center">

<img src="docs/images/banner.svg" alt="CodeSikho — learn to code in the language you think in" width="100%" />

# CodeSikho 🇮🇳

**Learn to code in the language you think in.**

A multilingual AI coding tutor that helps students understand programming concepts, solve coding doubts, and learn at their own pace.

[**Open CodeSikho**](https://codesikho.myself-manav24.workers.dev/) · [**Report a bug**](https://github.com/itzMANAV07/codesikho/issues) · [**Request a feature**](https://github.com/itzMANAV07/codesikho/issues)

</div>

---

## Contents

- [About](#about)
- [Preview](#preview)
- [Features](#features)
- [Languages](#languages)
- [Technology](#technology)
- [Run locally](#run-locally)
- [Deploy](#deploy-to-cloudflare-workers)
- [File attachment limits](#file-attachment-limits)
- [Privacy](#privacy)

## About

Many programming resources are written in English. CodeSikho helps make coding more approachable by letting students ask questions and receive explanations in a language they are comfortable with.

Ask about a programming concept, share an error, or attach study material. CodeSikho is designed to give clear, student-friendly explanations and readable code examples.

## Preview

<div align="center">
  <img src="docs/images/chat.png" alt="CodeSikho chat home screen" width="92%" />
  <p><em>A focused chat experience with language selection and a simple question composer.</em></p>
</div>

### How it works

<div align="center">
  <img src="docs/images/architecture.svg" alt="CodeSikho request flow: browser to Cloudflare Worker to Gemini API" width="90%" />
</div>

## Features

| Feature | What it does |
|---|---|
| Coding tutor | Explains programming concepts, errors, and code in beginner-friendly language. |
| Seven response languages | Choose English, Hindi, Tamil, Telugu, Bengali, Kannada, or Malayalam. |
| Formatted code | Displays Markdown answers and syntax-highlighted code with a copy button. |
| Typing effect | Reveals assistant answers gradually as they appear. |
| Searchable chat history | Saves conversations in the browser and lets you find chats by title or content. |
| Saved answers | Bookmark useful replies and jump back to them from the chat list. |
| Chat summaries | Request a short summary of the current conversation. |
| Share links | Create a link that lets anyone who has it view the shared conversation. |
| Document questions | Attach supported study files and ask questions about their contents. |
| Personalization | Switch between light and dark mode and choose a chat color palette. |
| Locked chats | Encrypt chats on the current device with a four-digit PIN and keep them in a separate folder. |
| Responsive layout | Use the chat on desktop, tablet, or mobile screens. |

## Languages

| Language | Name |
|---|---|
| English | English |
| Hindi | हिंदी |
| Tamil | தமிழ் |
| Telugu | తెలుగు |
| Bengali | বাংলা |
| Kannada | ಕನ್ನಡ |
| Malayalam | മലയാളം |

## Technology

| Part | Technology |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| AI responses | Google Gemini API |
| Hosting and API | Cloudflare Workers and Workers Assets |
| Document extraction | `pdf-parse`, `mammoth`, and `word-extractor` |

## Run locally

### Requirements

- [Node.js 22.12 or newer](https://nodejs.org/) and npm
- A [Google Gemini API key](https://aistudio.google.com/)

### Install

```bash
git clone https://github.com/itzMANAV07/codesikho.git
cd codesikho
npm install
```

Set your API key in the terminal before starting the development server. The key is read by the local API server; do not put it in frontend code or commit it to GitHub.

**Windows PowerShell**

```powershell
$env:GOOGLE_API_KEY="your-gemini-api-key"
npm run dev
```

**macOS or Linux**

```bash
export GOOGLE_API_KEY="your-gemini-api-key"
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000). The local chat API listens on port `3001`. `GEMINI_API_KEY` is also accepted instead of `GOOGLE_API_KEY`.

### Run with Docker

Install Docker Desktop, then set your key in the terminal without adding it to the project files.

**Windows PowerShell**

```powershell
$env:GOOGLE_API_KEY="your-gemini-api-key"
docker compose up --build
```

**macOS or Linux**

```bash
export GOOGLE_API_KEY="your-gemini-api-key"
docker compose up --build
```

Open [http://localhost:8787](http://localhost:8787). Stop the container with `Ctrl+C`. Docker reads the key from your environment; `.env` files are excluded from the image and Git.

### Install CodeSikho on a device

Open CodeSikho over HTTPS, then choose **Settings → Install CodeSikho**. If the browser does not show an install prompt, use its menu and select **Install CodeSikho** or **Add to Home Screen**. On iPhone or iPad, open the page in Safari, tap **Share**, then **Add to Home Screen**. The installed app caches only its static app shell; chat requests and API responses are never cached offline.

## Deploy to Cloudflare Workers

1. Connect this GitHub repository to a Cloudflare Worker.
2. Set the build command to `npm run build` and the deploy command to `npx wrangler deploy`.
3. Keep the project root directory blank.
4. In the Worker settings, open **Settings → Variables and Secrets** and add `GOOGLE_API_KEY` as an encrypted secret.
5. Deploy the Worker and open its `*.workers.dev` address.

The included [`wrangler.toml`](wrangler.toml) serves the React build from the Worker and routes `/api/*` requests through [`worker.js`](worker.js). The `nodejs_compat` flag enables the Node.js APIs used for PDF and Word document extraction.

## File attachment limits

- Up to **3 files** per message.
- Each file must be smaller than **5 MB**.
- Combined file size must be smaller than **8 MB**.
- Supported formats: PDF, DOC, DOCX, TXT, Markdown, and CSV.
- PDFs need selectable text; scanned image-only PDFs may not be readable.

## Privacy

- Chat history, selected language, appearance preferences, and PIN metadata are stored in the browser’s local storage. There is no account-based chat synchronization.
- Install mode stores the app shell and static files for offline startup; it does not cache chat API calls or answers.
- When you ask a question, your prompt and any relevant excerpts from attached files are sent to Google Gemini through the backend. Chat history is not sent automatically beyond the context needed for your current request.
- Shared chat links are viewable by anyone who has the link. Do not share conversations containing private information.
- Problem reports open GitHub or your email app with a blank report template; CodeSikho does not attach chat history to either report.
- Locked chats are encrypted on the current device. A forgotten PIN cannot recover them.
- Your Gemini API key belongs in the Cloudflare Worker’s encrypted secrets or your local server environment. Never commit it or expose it in a `REACT_APP_` variable.

## Security notes

- The API key stays on the server. The Worker checks same-origin requests, caps request size and conversation input, validates response language/history, and applies a best-effort per-isolate request limit.
- Production responses include a content security policy and browser security headers. The app does not use a third-party font service.
- No application can promise protection from every attack. For a public Worker, configure Cloudflare zone-level rate limiting and monitor Gemini usage as additional abuse protection.

## Contributing

Bug reports and ideas are welcome. [Open an issue](https://github.com/itzMANAV07/codesikho/issues) or submit a pull request.

---

<div align="center">

Made for students, one concept at a time.

</div>
