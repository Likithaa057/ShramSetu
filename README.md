# ShramSetu

**Tagline:** *Your Work. Your Records. Your Rights.*

A multilingual, voice-first employment documentation and wage transparency platform for informal and daily-wage workers in India. Built for the **Scaler × Wispr Hackathon Round 2**.

---

## 1. Problem Statement

Millions of informal and daily-wage workers in India—construction workers, electricians, plumbers, painters, carpenters, domestic workers, and local service providers—agree on wages, working hours, responsibilities, and payment dates verbally.

Because there is rarely a written record:
- Workers lack clear documentation of agreed employment terms.
- Payments are frequently delayed or partially paid.
- Workers struggle to track completed workdays across multiple jobs and calculate pending wages accurately.
- Language barriers and complex corporate software prevent workers with limited digital literacy from using traditional record-keeping tools.

## 2. Proposed Solution

**ShramSetu** is a mobile-first, voice-first web application that lets workers speak in plain language to record new jobs, log completed workdays, record received payments, and hear their exact pending wages aloud—without requiring paid AI keys or complicated workflows.

### Key Features
- **Voice-First Assistant (Web Speech API + Deterministic Rule-Based Parser):** Captures speech via the browser microphone in `en-IN` (English), `kn-IN` (Kannada), `hi-IN` (Hindi), `te-IN` (Telugu), and `ta-IN` (Tamil), extracts job/workday/payment fields deterministically, highlights any missing fields without inventing data, allows manual correction, and saves only after explicit worker confirmation.
- **Voice Responses (Browser SpeechSynthesis API):** Reads confirmations, expected earnings, and pending payments aloud in the selected language when supported, with a one-tap Mute/Unmute toggle.
- **Transparent Wage Calculation:**
  - `Expected earnings = Daily wage × Completed workdays` (uncompleted planned days are never counted)
  - `Outstanding amount = Expected earnings − Total received payments`
  - Overpayments / advances are explained clearly rather than shown as confusing negative balances.
- **Employment Term Explanation:** Flags missing payment dates, unclear daily wages, missing working hours, unclear responsibilities, and incomplete employer details in simple language—explicitly noting that ShramSetu keeps personal records and does not provide legal advice or verify employer statements.
- **Complete Worker Workflow:** 10 working pages covering Home, Worker Registration & Login, Worker Dashboard, Voice Assistant, Job Recording, Workday Tracking, Payment Tracking, Wage Summary, Work History, and Worker Profile.

---

## 3. Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend:** Java 17, Spring Boot 3.3.5, Spring Data JPA, Jakarta Bean Validation, Maven
- **Database:** MySQL 8.0 (with persistent Docker volume)
- **Voice Input & Output:** Browser `SpeechRecognition` / `webkitSpeechRecognition` + `SpeechSynthesis` APIs + local deterministic rule-based speech parser (no paid API keys required)
- **Deployment:** Docker & Docker Compose (`nginx` serving frontend on port `5173`, Spring Boot on port `8080`, MySQL on port `3306`)

*(Note for AI Studio Cloud Preview: Because Java/MySQL/Docker are not pre-installed in the browser preview sandbox, `server.ts` serves the React app on port `3000` with a local `node:sqlite` preview host that mirrors the Spring Boot REST contract, or proxies `/api/*` to Spring Boot when `SPRING_BOOT_URL` is configured.)*

---

## 4. Architecture

```
Browser (React SPA + Web Speech API + SpeechSynthesis)
   │
   │  /api/* (proxied by Nginx on :5173 in Docker)
   ▼
Java Spring Boot 3 REST API (:8080)
   ├── Controllers (Worker, Job, Workday, Payment, Voice, Health)
   ├── Services (WageCalculationService, SpeechParsingService, ...)
   └── Spring Data JPA Repositories
   │
   ▼
MySQL 8.0 Database (:3306, persistent volume shramsetu_mysql_data)
```

---

## 5. Database Structure (`mysql/init.sql`)

- **`workers`**: `id`, `name`, `phone` (unique, 10-digit Indian mobile), `work_type`, `language`, `daily_wage`, `location`, `created_at`
- **`jobs`**: `id`, `worker_id` (FK → `workers.id`), `employer_name`, `job_title`, `daily_wage`, `start_date`, `expected_duration`, `working_hours`, `responsibilities`, `payment_date`, `payment_terms`, `status`, `created_at`
- **`workdays`**: `id`, `job_id` (FK → `jobs.id`), `completed_days`, `work_date`, `notes`, `created_at`
- **`payments`**: `id`, `job_id` (FK → `jobs.id`), `amount`, `payment_date`, `payment_method`, `notes`, `client_request_id` (unique idempotency guard), `created_at`

---

## 6. Quick Start with Docker Compose

Ensure Docker and Docker Compose are installed. No secret API keys are required.

```bash
docker compose up --build
```

- **Frontend (ShramSetu App):** `http://localhost:5173`
- **Backend REST API:** `http://localhost:8080/api/health`
- **MySQL Database:** `localhost:3306` (database: `shramsetu`)

The backend container automatically waits for the MySQL container's `mysqladmin ping` healthcheck before starting. Data persists in the `shramsetu_mysql_data` Docker volume.

---

## 7. Local Development Instructions

### Option A: Full Java Spring Boot + MySQL + Vite Dev
1. Start MySQL 8.0 and run `mysql/init.sql` (or let Hibernate `ddl-auto: update` create tables in the `shramsetu` database).
2. Run the Spring Boot backend:
   ```bash
   cd backend
   mvn test
   mvn spring-boot:run
   ```
3. Run the React frontend pointing to Spring Boot:
   ```bash
   npm install
   VITE_API_BASE_URL=http://localhost:8080 npx vite --port 5173
   ```

### Option B: Preview Server (`server.ts` on Port 3000)
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

---

## 8. REST API Documentation

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Backend health check |
| `POST` | `/api/workers/register` | Register a new worker (validates 10-digit Indian mobile & daily wage) |
| `POST` | `/api/workers/login` | Demo worker login by registered phone number |
| `GET` | `/api/workers/{id}` | Get worker profile |
| `PUT` | `/api/workers/{id}` | Update worker profile & preferred language |
| `GET` | `/api/workers/{id}/dashboard` | Aggregated earnings overview, job summaries, and recent activity |
| `POST` | `/api/jobs` | Create a new job agreement |
| `GET` | `/api/jobs/{workerId}` | List all job summaries for a worker |
| `GET` | `/api/jobs/{jobId}/summary` | Detailed wage calculation and employment term warnings for a job |
| `PATCH` | `/api/jobs/{jobId}/status` | Update job status (`ACTIVE`, `COMPLETED`, `PAUSED`) |
| `POST` | `/api/workdays` | Record completed workdays (rejects negative/invalid days; requires confirmation if exceeding agreed duration) |
| `GET` | `/api/workdays/{jobId}` | List workday entries for a job |
| `POST` | `/api/payments` | Record a received payment (validates amount > 0 and prevents duplicate `clientRequestId`) |
| `GET` | `/api/payments/{jobId}` | List payments for a job |
| `POST` | `/api/voice/parse` | Local deterministic rule-based parser for speech transcripts |

---

## 9. Voice Feature Browser Compatibility Notes

- **Speech Recognition (`SpeechRecognition` / `webkitSpeechRecognition`):** Supported best in **Google Chrome** (Desktop & Android) and **Microsoft Edge**. Firefox and some mobile browsers do not enable Web Speech Recognition by default. ShramSetu explicitly detects browser support and shows a clear typed/sample-phrase fallback whenever unavailable.
- **Regional Languages (`en-IN`, `kn-IN`, `hi-IN`, `te-IN`, `ta-IN`):** Speech recognition and SpeechSynthesis voice availability depend on the user's browser and OS voice packs. If a regional voice is unavailable on a device, ShramSetu informs the user and falls back gracefully without faking microphone behavior.

---

## 10. Limitations & Future Improvements

### Current Limitations
- Worker authentication uses phone-number identification for hackathon demonstration rather than OTP/SMS verification.
- Speech extraction relies on local deterministic rule-based keyword and regex patterns rather than a cloud LLM, so phrasing outside common work/wage/payment patterns may require manual editing in the confirmation step.
- ShramSetu records personal worker logs only; it does not verify employer identities or provide legal representation.

### Future Improvements
- SMS OTP login and offline-first PWA sync (`IndexedDB` queue) for low-connectivity worksites.
- Shareable WhatsApp / PDF work agreement receipts in regional languages.
- Optional speech-to-text models for noisy construction environments and regional dialects.
