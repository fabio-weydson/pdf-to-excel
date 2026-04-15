# IA Doc Converter | PDF Bank Statement Converter

> Convert your bank statements and credit card bills from PDF to Excel (XLSX), CSV, or Text instantly!

**IA Doc Converter** is a modern, fast, and secure monorepo application to streamline the extraction of transactions from PDF documents. Whether your PDF is standard or requires a password, our engine safely extracts your data for easy accounting.

![App Screenshot](https://img.shields.io/badge/Status-Active-brightgreen) ![License](https://img.shields.io/badge/License-MIT-blue)

## Features

- **Accurate Extraction:** Uses `unpdf` and `pdf.js` to accurately parse tabular data into standard formats.
- **Multiple Formats:** Export transactions as `Excel (XLSX)`, `CSV` or `TXT`.
- **Password-Protected PDFs:** Built-in capability to parse encrypted PDFs securely. Parawords are used purely in memory and never stored.
- **Privacy-First & LGPD Compliant:** Your documents are never stored or shared with third parties. Auto-deletion workflows ensure no sensitive data is kept in the server.
- **Internationalization (i18n):** Full support for English and Portuguese (pt-BR).
- **SEO Optimized:** Multiple tailored landing pages to capture long-tail Google searches.

## Tech Stack

### Frontend (`/client`)
- **React.js 19** + **Vite**
- **TailwindCSS** for responsive styling
- **React Router** for declarative navigation
- **i18next** for localized experiences
- **Axios** for API communication

### Backend (`/server`)
- **Node.js** with **Hono** framework (Cloudflare Workers friendly)
- **Supabase Storage** for secure, temporary file handling and Signed URLs.
- **pdfjs-dist / unpdf** for PDF Parsing.
- **json2csv / xlsx** for output translations.

## Getting Started

### Prerequisites
- Node.js (v20+)
- npm or yarn
- Supabase Project (for storage)

### 1. Setup Backend
```bash
cd server
npm install
# Copy the `.env.example` to `.env` and fill in your Supabase keys and API secret
npm run dev
```

### 2. Setup Frontend
```bash
cd client
npm install
# Configure your VITE_API_URL and VITE_API_SECRET in the client's .env file
npm run dev
```

---

## 🔮 Future Implementations (Roadmap)

We are actively working to take this converter to the next level:

- **AI Spending Analyzer (Analisador de Gastos com IA):** 
  - Integrate Large Language Models (LLMs) to automatically categorize every transaction.
  - Generative AI insights and patterns to identify reckless spending or subscription waste.
- **Bank Custom parsers:**
  - Standardized templates catered explicitly per bank (Nubank, Itaú, Chase, etc.) for zero-error parsing.
- **Custom Categorization Rules:** users able to set up their own automatic tagging keywords.

---

## 🤝 Open for Contributions!

This repository is completely open-source and **we welcome contributions of all types!**
Whether you want to add support for a new bank's layout, improve the UI, translate the application, or squish a bug, we'd love to see your Pull Request.

### How to contribute:
1. **Fork** this repository.
2. Create a new branch: `git checkout -b feature/minha-feature`.
3. Make your changes and commit them: `git commit -m 'Add nova funcionalidade incrível'`.
4. Push to the branch: `git push origin feature/minha-feature`.
5. Open a **Pull Request** explaining your changes!

For major changes, please open an issue first to discuss what you would like to change.

## License
MIT
