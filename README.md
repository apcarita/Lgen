# Law Office AI Agent

A voice-first law office management system with AI-powered document editing, built specifically for Massachusetts real estate and inheritance law.

## Features

- **Voice-First Interface**: Natural language interaction via xAI Grok Voice API (text interface available for testing)
- **Intelligent Document Editing**: Cursor-style precision editing powered by Gemini 3 Flash
- **Legal Knowledge Base**: RAG system with Massachusetts General Laws
- **Zero-Hallucination Citations**: All legal citations verified against source database
- **Client & Case Management**: SQLite-based client and case tracking
- **Professional Output**: Markdown → Pandoc → DOCX with custom templates
- **Configurable Approvals**: Voice-based approval workflows for sensitive actions

## Architecture

```
User Voice → Grok Agent → Gemini Document Agent → Markdown Files → Pandoc → DOCX
                ↓
         Legal RAG System (MA Laws)
                ↓
         Citation Verifier
```

## Prerequisites

- **Node.js** 18+ and npm
- **Pandoc** (for document conversion)
  - macOS: `brew install pandoc`
  - Windows: `choco install pandoc`
  - Linux: `apt install pandoc`
- **API Keys**:
  - Gemini API key (required)
  - OpenAI API key (for embeddings)
  - xAI API key (optional, for voice features)

## Installation

1. **Clone and install dependencies**:
   ```bash
   npm install
   ```

2. **Set up environment variables**:
   Create a `.env` file in the project root:
   ```env
   GEMINI_API_KEY=your_gemini_key_here
   OPENAI_API_KEY=your_openai_key_here
   XAI_API_KEY=your_xai_key_here  # Optional
   ```

3. **Initialize databases**:
   ```bash
   npm run init-db
   ```

   This will:
   - Create SQLite databases for laws and clients
   - Seed sample MA law data
   - Create sample clients and cases

4. **Optional - Scrape real MA laws**:
   ```bash
   npm run init-db:full
   ```
   This scrapes actual statutes from malegislature.gov and generates embeddings (may take 10-20 minutes).

## Development

Start the development server:
```bash
npm run tauri:dev
```

This launches the Tauri app with hot-reload enabled.

## Usage

### Text Interface (for testing)

1. Select a client from the left panel
2. Type commands in the voice interface:
   - "Create a new will for John Smith"
   - "Add a beneficiary clause for his daughter Sarah"
   - "Add executor appointment for his wife Jane"

### Document Operations

- **Create documents**: "Create a new will for [client name]"
- **Edit documents**: "Add a section about [topic]"
- **Research law**: "What are the MA requirements for will attestation?"
- **Export**: Click "Export to Word" button

### Client Management

- Search clients in the left panel
- Click to select a client (sets context for document creation)

## Project Structure

```
lgen/
├── src/
│   ├── components/          # React UI components
│   │   ├── DocumentEditor.tsx
│   │   ├── VoiceInterface.tsx
│   │   ├── AgentStatus.tsx
│   │   └── ClientManager.tsx
│   ├── services/            # Core business logic
│   │   ├── agents/          # Voice and document agents
│   │   ├── markdown/        # Document editing & conversion
│   │   ├── rag/            # Legal knowledge base
│   │   ├── clients/        # Client management
│   │   └── approval.ts     # Approval workflows
│   ├── lib/                # Utilities
│   └── App.tsx            # Main application
├── data/
│   ├── documents/          # Markdown documents
│   ├── templates/          # Templates
│   ├── exports/            # Generated DOCX files
│   ├── ma_laws.db         # Legal knowledge base
│   └── clients.db         # Client database
├── scripts/
│   └── init-database.ts   # Database initialization
└── src-tauri/             # Tauri configuration
```

## How It Works

### Document Editing (Cursor-Style)

The document agent uses Gemini's function calling to make precise edits:

1. User: "Add a beneficiary clause for Sarah Smith"
2. Gemini reads current document
3. Gemini queries RAG for relevant MA inheritance law
4. Gemini calls `insert_after()` function with exact markdown
5. TypeScript service executes the edit
6. UI updates with live preview

### Legal Research (Zero-Hallucination)

1. User mentions a legal requirement
2. Document agent MUST call `query_law()` function
3. RAG system searches MA laws database
4. Only verified statutes returned to agent
5. Agent cites specific chapter and section
6. Citation verifier validates all citations
7. Invalid citations rejected before showing to user

### Voice Integration

The voice agent (Grok) handles conversation flow:
- Transcribes user speech
- Repeats back for confirmation
- Delegates to document agent
- Provides status updates
- Reads results back to user

## Configuration

### Approval Levels

Edit `src/services/approval.ts` to configure which actions require approval:

- **AUTO**: No approval needed (research, drafting)
- **VOICE**: Voice confirmation (sending emails, filing)
- **EXPLICIT**: UI confirmation (legal filings, signatures)

### Templates

Add markdown templates in `data/templates/markdown/`:
- `will.md` - Will template
- `deed.md` - Real estate deed
- `contract.md` - Contract template

Add DOCX templates in `data/templates/docx/` for Pandoc styling.

## API Usage

### Document Agent

```typescript
import { DocumentAgent } from './services/agents/document-agent';

const agent = new DocumentAgent();

const result = await agent.processInstruction(
  "Add a testator clause",
  "./data/documents/wills/smith_will.md",
  { client: { name: "John Smith" } }
);
```

### Legal RAG

```typescript
import { LegalRAG } from './services/rag/engine';

const rag = new LegalRAG();
const statutes = await rag.query("will attestation requirements");
```

### Client Manager

```typescript
import { clientManager } from './services/clients/manager';

const client = clientManager.createClient({
  name: "Jane Doe",
  email: "jane@example.com"
});

const case = clientManager.createCase({
  client_id: client.id,
  title: "Estate Planning",
  type: "Will"
});
```

## Deployment

Build for production:
```bash
npm run tauri:build
```

This creates native installers:
- macOS: `.dmg` (~80MB)
- Windows: `.msi` (~70MB)
- Linux: `.AppImage` (~75MB)

## Troubleshooting

### Pandoc not found
Install Pandoc as described in Prerequisites section.

### Database errors
Run `npm run init-db` to recreate databases.

### API key errors
Ensure `.env` file exists with valid API keys.

### No documents appearing
Check that `data/documents/` directory exists and has proper permissions.

## Future Enhancements

- [ ] Actual xAI Grok Voice API integration (when available)
- [ ] SQLite vector extension for true semantic search
- [ ] Email integration (SMTP/IMAP)
- [ ] Calendar integration
- [ ] Multi-state law support
- [ ] Document version control
- [ ] Collaborative editing

## License

Private - All rights reserved

## Support

For issues or questions, check the console logs and database contents.

---

**Built with**: TypeScript • React • Tauri • Gemini 3 • SQLite • Pandoc
