# ViralLens — Chat With Your Documents

A first shippable MVP for the ViralLens take-home: user accounts, private PDF upload, text extraction, chunking, embeddings, semantic retrieval, grounded answers with source excerpts, replacement/version handling, and deletion.

## Requirements

- Node.js 20.11+ (Node 22 LTS recommended)
- npm 10+
- A Gemini API key with access to `gemini-embedding-001` and `gemini-2.5-flash`

## Run locally (one-time setup)

1. Extract the ZIP and open a terminal in the project root.
2. Copy `.env.example` to both `.env` (project root) and `apps/api/.env`.
3. Add your Gemini key to `GEMINI_API_KEY` and replace `JWT_SECRET` with a random value of at least 32 characters in both files. Set `FRONTEND_ORIGIN=http://localhost:3000`. The API loads `apps/api/.env` locally; Prisma also reads it for database commands.
4. Install dependencies and initialize the database:

   ```bash
   npm install
   npm run db:push
   ```

5. Start frontend and backend together:

   ```bash
   npm run dev
   ```

6. Open **http://localhost:3000**. The API health endpoint is **http://localhost:4000/api/health**. Keep the root `.env` file in place; the API loads it from the workspace root.

The SQLite database is created at `apps/api/prisma/dev.db`. Uploaded source PDFs are processed in a temporary upload folder and removed after processing; extracted text and embeddings are stored as document chunks.

## How to use

1. Register with an email and password (minimum 8 characters).
2. Upload a text-based PDF (maximum 20 MB).
3. Wait for indexing to finish.
4. Ask a question in the chat. Answers are constrained to retrieved excerpts and show source document, page (when PDF page boundaries are available), and a short excerpt.
5. Upload a newer PDF with the same filename to replace the prior version and re-index its chunks.
6. Delete a document to cascade-delete all its chunks and embeddings.

## Architecture

- **Web:** Next.js 15, React 19, TypeScript, Tailwind CSS.
- **API:** Express, TypeScript, JWT authentication, bcrypt password hashing, Zod validation.
- **Persistence:** Prisma + SQLite for a zero-service local setup.
- **Document parsing:** `pdf-parse`; page boundaries are retained through the parser’s per-page render callback. Text items are grouped by approximate vertical position and horizontal gaps to preserve some line/column structure in table-like PDFs; this is heuristic, not full table reconstruction.
- **RAG:** Gemini embeddings (`gemini-embedding-001`), application-side cosine similarity, top-six retrieval, Gemini chat (`gemini-2.5-flash`).
- **Isolation:** every document query is scoped by the authenticated user ID; document IDs are checked against the owner for deletion. Uploaded filenames are treated as display names, never as filesystem paths.
- **Version replacement:** the new PDF is parsed and embedded before the active version is changed. A database transaction then increments the version and swaps all chunks atomically, so a parsing/embedding failure leaves the previous ready version intact.

## Decisions and trade-offs

- SQLite and JSON-stored vectors keep the evaluator setup to one command and avoid a separate vector database. This is suitable for a small take-home dataset, not a large multi-tenant production corpus.
- The MVP accepts PDF only. Scanned/image-only PDFs require OCR and are rejected with a clear message. Table-like layouts are preserved heuristically from PDF text coordinates, but merged cells, multi-page tables, and complex layouts are not reliably reconstructed.
- Chunking uses overlapping character windows. Production should use token-aware, structure-aware chunking and preserve headings/table rows.
- Retrieval is exact cosine similarity in the API process. Production should use pgvector or a managed vector store with metadata filtering and indexes.
- The API sends only retrieved excerpts to the LLM, uses low temperature, treats document text as untrusted data, asks it to abstain when evidence is missing, and requires source markers. The API only returns citation objects for source markers that map to retrieved excerpts. This checks citation references, not semantic entailment; hallucinations and prompt injection are not eliminated.
- The UI returns only the retrieved excerpts referenced by valid source markers. This is a traceability aid, not proof that every generated sentence is entailed by its source.
- JWTs are stored in browser localStorage for this time-boxed demo. The API requires an explicitly configured 32+ character JWT secret, restricts CORS to `FRONTEND_ORIGIN`, and applies basic in-memory rate limits to signup, login, and chat. These limits reset on restart and are not shared across instances. A production release should use secure, HttpOnly, SameSite cookies, CSRF protections, a shared rate-limit store, email verification, password reset, and stronger session controls.
- Original PDF bytes are deleted after processing in this MVP; extracted text and embeddings remain until the user deletes the document. A production system should use encrypted object storage, retention controls, backups, and auditable deletion workflows.

## What is intentionally not built

- OCR for scanned PDFs, DOCX/Office support, table-aware extraction, streaming responses, conversation history persistence, shared workspaces, billing, admin tooling, and background job queues.
- No ready-made chat-with-documents product or template is used.

## Security notes / known risks

- Set a strong `JWT_SECRET` (32+ characters) and keep `.env` out of source control.
- Set `FRONTEND_ORIGIN` to the exact deployed frontend origin.
- The API checks the PDF signature in addition to the extension/MIME type and applies basic in-memory rate limits. Add upload malware scanning, quotas, distributed rate limiting, request logging with PII redaction, and abuse monitoring before production.
- Embeddings and retrieved text are sent to the configured AI provider; disclose this to users and confirm data-processing terms before real confidential data is uploaded.
- Deletion cascades from a document to its chunks in the SQLite database. Backups, logs, and external AI provider retention are outside this MVP's deletion boundary.
- This starter has not undergone a formal security audit.

## Deployment

### API (Render / Railway / any Node host)
- Create a Node web service from the repository.
- Root directory: project root.
- Build command: `npm install && npm run db:push && npm run build -w @virallens/api`
- Start command: `npm run start -w @virallens/api`
- Set `GEMINI_API_KEY`, `JWT_SECRET`, `DATABASE_URL`, `API_PORT` (the API also honors the host-provided `PORT`), `GEMINI_CHAT_MODEL`, `GEMINI_EMBEDDING_MODEL`, `FRONTEND_ORIGIN`, and `MAX_FILE_SIZE_MB`.
- **Important:** SQLite on ephemeral hosts can be lost on redeploy/restart. Attach a persistent disk and point `DATABASE_URL` to it, or switch to managed PostgreSQL for a real deployment. For this demo, a persistent disk is required.
- Configure persistent storage for `apps/api/uploads` if you later retain originals (this MVP deletes them after parsing).

### Frontend (Vercel)
- Import the repository into Vercel and set the root directory to `apps/web`.
- Set `NEXT_PUBLIC_API_URL` to the deployed API base URL (no trailing slash).
- Deploy. Ensure the API CORS policy allows the deployed frontend origin.

## AI-assisted development record

The implementation prompt/rules used are in `AI_NOTES.md`. Example AI error caught: an early implementation flattened PDF text items into one space-separated string, which could merge table columns and obscure row relationships. The parser was changed to group text items by approximate page coordinates and preserve larger horizontal gaps as column separators. This improves simple table-like layouts but does not solve complex table reconstruction; verify with representative PDFs.

## Demo video outline (2–3 minutes)

1. Register a new user.
2. Upload a PDF and show indexing status/chunk count.
3. Ask a factual question and open the returned source excerpt/page.
4. Ask a question not answered by the file and show the abstention response.
5. Upload a revised file with the same filename and show the version increment.
6. Delete the document and explain the cascade deletion of chunks and embeddings.
7. Defend the strongest decision: per-user retrieval scoping and evidence-first abstention.

## Suggested Git commits

The ZIP does not include a pre-existing Git history. After extraction, initialize it and make meaningful commits:

```bash
git init
git add .
git commit -m "chore: scaffold Next.js and Express workspace"
git add .
git commit -m "feat: add private PDF ingestion and RAG chat"
```

For the take-home, use your actual commit history as you implement and test; do not claim commits that were not made.


## Free-tier AI provider

This version uses Google's Gemini Developer API for both generation and embeddings:
- Chat model: `gemini-2.5-flash`
- Embedding model: `gemini-embedding-001`

Create a key at [Google AI Studio](https://aistudio.google.com/app/apikey) and set `GEMINI_API_KEY` in your root `.env`. The Gemini Developer API currently lists a free tier for selected models, but model availability, regional access, quotas and rate limits can change. Google's free tier may use submitted content to improve its products. Do not upload confidential documents when using the free tier. Review [current pricing and terms](https://ai.google.dev/gemini-api/docs/pricing) before use.
