# Anchor ⚓

> A calm, personal archive and life record management system. Organize documents, attachments, labelled metadata, and life milestones with structured timelines, instant search, and recurring reminder scheduling.

---

## 🌟 Key Features

- **📅 Chronological Timelines & Record Views:** Organize disparate items, documents, and historical notes into structured records with visual timeline tracking.
- **🏷️ Structured Attributes & Key-Value Details:** Attach custom typed metadata (amounts, reference IDs, expiration dates) directly to records and items.
- **🔍 Instant Global Search:** Real-time search across all records, descriptions, tags, and custom metadata fields.
- **📎 Multi-Media Lightbox & Document Previews:** Integrated modal previews for PDFs, images, and staged file uploads.
- **⏰ Smart Reminders & Recurrence Engine:** Set reminder dates with iCalendar (`.ics`) RFC-compliant recurrence rules (`RRULE`) for calendar sync.
- **🐳 Self-Hosted & Container-Ready:** Complete multi-container orchestration with PostgreSQL and automated schema migration via Drizzle ORM.

---

## 🛠️ Architecture & Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS |
| **Backend** | Node.js, Express, TypeScript |
| **Database & ORM** | PostgreSQL, Drizzle ORM, Drizzle Kit |
| **Deployment** | Docker, Docker Compose |

---

## 🚀 Getting Started

### Prerequisites
- [Docker](https://www.docker.com/) & Docker Compose **or** Node.js 20+

### Option 1: Running with Docker Compose (Recommended)

1. Clone the repository:
   ```bash
   git clone https://github.com/kv1311/anchor.git
   cd anchor
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   # Edit .env with your preferred database credentials and API keys
   ```

3. Spin up the application:
   ```bash
   docker compose up -d
   ```

The application will be live at `http://localhost:3000`.

---

### Option 2: Running Locally (Development)

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run database migrations:
   ```bash
   npm run db:migrate
   ```

3. Start development server:
   ```bash
   npm run dev
   ```

---

## 📁 Project Structure

```
├── drizzle/            # Drizzle database migrations and schemas
├── src/
│   ├── components/     # React UI components (RecordView, Lightbox, Search, etc.)
│   ├── data/           # State management & in-memory caches
│   ├── db/             # Drizzle ORM schema definitions and client
│   ├── lib/            # Zod validation schemas and utility helpers
│   ├── services/       # Repositories, recurrence engine, and API clients
│   └── App.tsx         # Main application coordinator
├── docker-compose.yml  # Multi-container production deployment
├── server.ts           # Express backend server with Vite middleware
└── vite.config.ts      # Vite bundler configuration
```

---

## 📄 License
MIT License.
