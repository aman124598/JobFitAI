# JobFit AI 🎯

A powerful Next.js application that uses Google's Gemini AI to analyze resumes against job descriptions and provide detailed feedback and improvement suggestions.

![JobFit AI](https://img.shields.io/badge/AI-Powered-red?style=for-the-badge&logo=google&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge&logo=typescript&logoColor=white)

## ✨ Features

- **🤖 AI-Powered Analysis**: Instantly analyze your resume against any job posting using Google Gemini AI
- Compare distinct job terms with your resume and inspect matching and missing words.
- Upload a text-based PDF, DOCX or UTF-8 TXT (5 MB each) or paste 20 to 40,000 characters per document.
- Enable optional Gemini coaching or choose keyword-only comparison on the app server.
- Copy, share, download or print reports. Opt in to save the last ten reports in this browser.

## 🛠️ Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS
- **AI**: Google Gemini via REST
- **File Processing**: PDF-Parse, Mammoth.js

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Google AI Studio API key

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd resume-analyzer
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   touch .env.local
   ```
   
   Edit `.env.local` and add your Gemini API key:
   ```
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Getting a Gemini API Key

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Create a new API key
4. Copy the key to your `.env.local` file

## Usage

1. **Upload Resume**: Click or drag and drop your resume file (PDF, TXT or DOCX)
2. **Enter Job Description**: Paste the job description in the text area
3. **Analyze**: Click the "Analyze Resume" button
4. **Review Results**: Get detailed AI-powered feedback and suggestions

### Resume builder

Select **Build / edit** on the resume card. Import a text PDF, DOCX, TXT or .tex file, or start with a template. In text mode, highlight 20–3,000 characters to request an optional Gemini revision. Review the suggestion before accepting it.

**LaTeX code** converts the current text to a standalone article. The browser previews common sections, lists and bold text without executing TeX. Print uses this approximation. Download the .tex source and compile it with your TeX distribution for exact layout. Keep a copy before converting to text, analyzing or refreshing. **Use resume** copies readable preview text to the analyzer.

Choose **Sample JDs** on the job description card to load one of 16 roles.

## Project Structure

```
src/
├── app/
│   ├── api/analyze/          # API route for resume analysis
│   ├── globals.css           # Global styles
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Main page
├── components/document-input.tsx
└── lib/
    ├── gemini.ts            # Optional feedback
    └── match.ts             # Keyword overlap
```

## Testing

With the app running on port 3000, run `node --test analyze.test.mjs builder.test.mjs` with Node 22+. Set TEST_URL for another local port. These tests disable AI.

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `GEMINI_API_KEY` | Server-only Gemini API key | For AI feedback |
| GEMINI_MODEL | Defaults to gemini-3.1-flash-lite | No |

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

If you encounter any issues or have questions:
1. Check the existing issues
2. Create a new issue with detailed information
3. Include error messages and steps to reproduce

## Acknowledgments

- Google Gemini AI for powering the analysis
- Aceternity UI for beautiful components
- Next.js team for the amazing framework
