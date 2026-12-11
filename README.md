# CodeSikho AI 🇮🇳

<div align="center">



![CodeSikho Banner](https://img.shields.io/badge/CodeSikho-AI%20Coding%20Assistant-4ade80?style=for-the-badge&logo=react)




![Made for India](https://img.shields.io/badge/Made%20for-Bharat%20🇮🇳-FF9933?style=for-the-badge)




![Hackathon](https://img.shields.io/badge/AI%20for%20Bharat-Hackathon%202026-3b82f6?style=for-the-badge)



An AI-powered multilingual coding assistant that helps you learn
programming in Hindi and regional Indian languages.

Built for the **AI for Bharat Hackathon 2026**.

</div>

## What it does

- 💬 Answers coding doubts in Hindi and regional languages
- 📖 Explains programming concepts in simple, native language
- 🎓 Teaches programming step by step like a personal tutor

## Why it exists

Most coding resources are in English. CodeSikho removes that barrier
— so anyone in India can learn to code in the language they think in.

## Tech Stack



![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)




![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)




![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)




![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)




![Google Gemini](https://img.shields.io/badge/Google_Gemini-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)



## Live Demo

🔗 [codesikho-eight.vercel.app](https://codesikho-eight.vercel.app)

## Run Locally

Install dependencies with `npm install`, then start the app and local chat API with `npm run dev`.

Set `GOOGLE_API_KEY` in the environment before starting the development server. `GEMINI_API_KEY` is also accepted. The key stays on the server and is not sent to the browser.

## Deploy to Cloudflare Pages

1. Push this repository to GitHub.
2. In Cloudflare, open **Workers & Pages** → **Create application** → **Pages** → **Connect to Git**.
3. Choose `itzMANAV07/codesikho` and the `main` branch.
4. Set the build command to `npm run build` and the build output directory to `build`.
5. In the Pages project, open **Settings** → **Variables and Secrets**. Add `GOOGLE_API_KEY` as a secret for production (and preview if you use preview deployments). Never put the key in the React code or a `REACT_APP_` variable.
6. Deploy. Cloudflare builds the React site and deploys `functions/api/chat.js` as `/api/chat`.
7. Open the `*.pages.dev` URL and try a chat. Later pushes to `main` deploy automatically.

The Pages Function uses the Node.js compatibility flag in `wrangler.toml` to read PDF and Word files. Scanned PDFs without selectable text are not supported.
