<div align="center">

<img src="docs/banner.svg" alt="PulseAI banner" width="100%">

# 💬 PulseAI

### An AI chat app with streaming answers, English and Gujarati output, quizzes and saved history.

![PHP](https://img.shields.io/badge/PHP-8-777BB4?logo=php&logoColor=white)
![XAMPP](https://img.shields.io/badge/Runs%20on-XAMPP-FB7A24?logo=xampp&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue)

</div>

---

## ✨ Features

- 👤 **Accounts** – sign up, log in and log out with bcrypt-hashed passwords and signed session tokens
- ⚡ **Streaming answers** – replies appear word by word (Server-Sent Events)
- 🌐 **English & Gujarati answers** – choose English, Gujarati or both side by side; switch from the chat header
- 🎓 **Learn Loop** – turn any answer into a 3-question quiz with instant feedback and an all-time score
- 🧠 **Conversation memory** and 🗂️ **saved chat history** per user
- 🎨 **Image generation** – logos and illustrations are drawn as sanitised SVG
- 🔑 **Account tools** – change password, export your data as JSON, download a chat as Markdown, copy answers, delete account
- ⚙️ **Settings** – theme (light/dark/system) and response style (concise, balanced, detailed)
- 🔒 **Safe by default** – escaped output, input validation, rate limiting, API key kept on the server
- 📱 **Responsive and installable** – works on phones and can be added to the home screen over HTTPS

## 🚀 Run it with XAMPP (nothing else to install)

1. Copy this folder to `C:\xampp\htdocs\pulseai`.
2. Open the XAMPP Control Panel and start **Apache**.
3. Open `config.local.php`, paste your AI API key and save (it is preset for Google Gemini).
4. Open **http://localhost/pulseai/check.php**. Every line should be green. It tests your key with a live call.
5. Open **http://localhost/pulseai/** in Chrome.

**On your phone:** connect it to the same Wi-Fi as the PC, open **http://localhost/pulseai/phone.php** on the PC, and type the address it shows into Chrome on the phone. Allow Apache in the Windows Firewall if asked.

The API key must be a key for an OpenAI-compatible provider. For another provider also set `llm_api_url` and `llm_model` in `config.local.php`.

## 🛠 Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | PHP 8 on Apache (XAMPP) |
| Streaming | cURL to the AI API, Server-Sent Events to the browser |
| Auth | `password_hash` (bcrypt) and HMAC-signed tokens |
| Storage | JSON file in `data/` (blocked from the web), easy to move to MySQL |

## 🏗 Architecture

```
Browser ──fetch + token──▶ api.php ──cURL (stream)──▶ AI API
   ▲                         │                           │
   └───── SSE tokens ◀───────┴────── streamed chunks ◀───┘
```

## 📁 Project Structure

```
pulseai/
├── index.html · style.css · app.js     # Client
├── privacy.html · phone.php · check.php            # Privacy page, phone address helper
├── manifest.webmanifest · sw.js · icons
├── api.php                             # Whole backend: auth, settings, chats, AI streaming
├── config.php · config.local.php       # Settings and your private API key (git-ignored)
├── data/                               # JSON database (created automatically, git-ignored)
├── docs/                               # API.md, banner.svg
└── SECURITY.md · CONTRIBUTING.md · LICENSE
```

## 🗺 Roadmap

- [x] Accounts, streaming, bilingual answers, Learn Loop
- [ ] MySQL storage and password reset by email
- [ ] Revoke old tokens after a password change
- [ ] Voice input and file uploads

## 👤 Author

**Your Name** · Full-stack Developer
📧 you@example.com · [GitHub](https://github.com/your-username) · [LinkedIn](https://linkedin.com/in/your-username)

## 📄 License

MIT. See [LICENSE](LICENSE).
