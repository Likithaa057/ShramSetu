# ShramSetu

**Tagline:** *Your Work. Your Records. Your Rights.*

A multilingual, voice-first employment documentation and wage transparency platform for informal and daily-wage workers in India. Built for the **Scaler × Wispr Hackathon Round 2**.

## Live Demo

- **Live Application:** https://shramsetu-frontend.onrender.com/
- **Backend Health Check:** https://shramsetu-backend-sttk.onrender.com/api/health
- **GitHub Repository:** https://github.com/Likithaa057/ShramSetu

> **Note:** The application is deployed using Render's free services. The backend may take some time to respond when it wakes up after a period of inactivity.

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

- **Voice-First Assistant (Web Speech API + Deterministic Rule-Based Parser):** Captures speech via the browser microphone in `en-IN` (English), `kn-IN` (Kannada), `hi-IN` (Hindi), `te-IN` (Telugu), and `ta-IN` (Tamil). Extracts job, workday, and payment fields using deterministic rules, highlights missing fields without inventing data, allows manual correction, and saves only after explicit worker confirmation.

- **Voice Responses (Browser SpeechSynthesis API):** Reads confirmations, expected earnings, and pending payments aloud in the selected language when supported, with a one-tap Mute/Unmute toggle.

- **Transparent Wage Calculation:**
  - `Expected earnings = Daily wage × Completed workdays`
  - `Outstanding amount = Expected earnings − Total received payments`
  - Uncompleted planned workdays are never counted.
  - Overpayments and advances are explained clearly rather than shown as confusing negative balances.

- **Employment Term Explanation:** Flags missing payment dates, unclear daily wages, missing working hours, unclear responsibilities, and incomplete employer details in simple language. ShramSetu maintains personal records but does not provide legal advice or verify employer statements.

- **Complete Worker Workflow:** Includes 10 working pages covering Home, Worker Registration & Login, Worker Dashboard, Voice Assistant, Job Recording, Workday Tracking, Payment Tracking, Wage Summary, Work History, and Worker Profile.

---

## 3. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons |
| Backend | Java 17, Spring Boot 3.3.5, Spring Data JPA, Jakarta Bean Validation, Maven |
| Local Database | MySQL 8.0 with persistent Docker volume |
| Cloud Database | TiDB Cloud Starter (MySQL-compatible) |
| Voice Input | Browser SpeechRecognition / webkitSpeechRecognition APIs |
| Voice Output | Browser SpeechSynthesis API |
| Speech Processing | Local deterministic rule-based speech parser |
| Containerization | Docker and Docker Compose |
| Frontend Deployment | Render Static Site |
| Backend Deployment | Render Web Service |
| Cloud Database Hosting | TiDB Cloud Starter |

No paid AI API keys are required for the core application.

**Local Docker configuration:**
- Frontend: Nginx on port `5173`
- Backend: Spring Boot on port `8080`
- Database: MySQL on port `3306`

**Cloud deployment:** The deployed frontend and backend run on Render, while the application database is hosted on TiDB Cloud Starter.

*Note for AI Studio Cloud Preview: Because Java, MySQL, and Docker are not pre-installed in the browser preview sandbox, `server.ts` serves the React app on port `3000` with a local `node:sqlite` preview host that mirrors the Spring Boot REST contract, or proxies `/api/*` to Spring Boot when `SPRING_BOOT_URL` is configured.*

---

## 4. Architecture

### Application Architecture

```text
Browser (React SPA + Web Speech API + SpeechSynthesis)
   |
   | /api/*
   v
Nginx Frontend (:5173)
   |
   v
Java Spring Boot 3 REST API (:8080)
   |
   ├── Controllers
   |     ├── Worker Controller
   |     ├── Job Controller
   |     ├── Workday Controller
   |     ├── Payment Controller
   |     ├── Voice Controller
   |     └── Health Controller
   |
   ├── Services
   |     ├── WageCalculationService
   |     ├── SpeechParsingService
   |     └── Other Business Services
   |
   └── Spring Data JPA Repositories
          |
          v
      MySQL 8.0 (Local)
      TiDB Cloud (Deployed)
```

### Cloud Deployment Architecture

```text
User's Browser
      |
      v
Render Static Site
(ShramSetu Frontend)
      |
      v
Render Web Service
(Java Spring Boot Backend)
      |
      v
TiDB Cloud Starter
(MySQL-Compatible Database)
```

---

## 5. Database Structure

Database initialization file: `mysql/init.sql`

### Workers

Stores worker profile information.

- `id`
- `name`
- `phone` (unique, 10-digit Indian mobile number)
- `work_type`
- `language`
- `daily_wage`
- `location`
- `created_at`

### Jobs

Stores employment and job agreement details.

- `id`
- `worker_id` (FK → `workers.id`)
- `employer_name`
- `job_title`
- `daily_wage`
- `start_date`
- `expected_duration`
- `working_hours`
- `responsibilities`
- `payment_date`
- `payment_terms`
- `status`
- `created_at`

### Workdays

Stores completed workday records.

- `id`
- `job_id` (FK → `jobs.id`)
- `completed_days`
- `work_date`
- `notes`
- `created_at`

### Payments

Stores received payment records.

- `id`
- `job_id` (FK → `jobs.id`)
- `amount`
- `payment_date`
- `payment_method`
- `notes`
- `client_request_id` (unique idempotency guard)
- `created_at`

---

## 6. Quick Start with Docker Compose

Ensure Docker and Docker Compose are installed.

No secret API keys are required.

### Step 1: Clone the Repository

```bash
git clone https://github.com/Likithaa057/ShramSetu.git
cd ShramSetu
```

### Step 2: Start the Application

```bash
docker compose up --build
```

### Step 3: Open the Application

| Component | Local URL |
|---|---|
| Frontend Application | http://localhost:5173 |
| Backend Health Check | http://localhost:8080/api/health |
| MySQL Database | localhost:3306 |
| Database Name | `shramsetu` |

The backend container automatically waits for the MySQL container's `mysqladmin ping` health check before starting.

Database data persists in the `shramsetu_mysql_data` Docker volume.

---

## 7. Local Development Instructions

### Option A: Java Spring Boot + MySQL + Vite

1. Start MySQL 8.0 and run `mysql/init.sql`, or allow Hibernate `ddl-auto: update` to create tables in the `shramsetu` database.
2. Start the Spring Boot backend:

```bash
cd backend
mvn test
mvn spring-boot:run
```

3. In a separate terminal, install frontend dependencies and start Vite:

```bash
npm install
```

For PowerShell:

```powershell
$env:VITE_API_BASE_URL="http://localhost:8080"
npx vite --port 5173
```

### Option B: AI Studio Preview Server

To run the preview server:

```bash
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## 8. REST API Documentation

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Backend health check |
| `POST` | `/api/workers/register` | Register a new worker |
| `POST` | `/api/workers/login` | Demo worker login using registered phone number |
| `GET` | `/api/workers/{id}` | Get worker profile |
| `PUT` | `/api/workers/{id}` | Update worker profile and preferred language |
| `GET` | `/api/workers/{id}/dashboard` | Get earnings overview, job summaries, and recent activity |
| `POST` | `/api/jobs` | Create a new job agreement |
| `GET` | `/api/jobs/{workerId}` | List all job summaries for a worker |
| `GET` | `/api/jobs/{jobId}/summary` | Get wage calculation and employment term warnings |
| `PATCH` | `/api/jobs/{jobId}/status` | Update job status (`ACTIVE`, `COMPLETED`, `PAUSED`) |
| `POST` | `/api/workdays` | Record completed workdays |
| `GET` | `/api/workdays/{jobId}` | List workday entries for a job |
| `POST` | `/api/payments` | Record a received payment |
| `GET` | `/api/payments/{jobId}` | List payments for a job |
| `POST` | `/api/voice/parse` | Parse speech transcripts using local deterministic rules |

---

## 9. Voice Feature Browser Compatibility

### Speech Recognition

`SpeechRecognition` / `webkitSpeechRecognition` is best supported in Google Chrome and Microsoft Edge.

- Chrome: Desktop and Android support, depending on browser version and device.
- Microsoft Edge: Supported, depending on browser version and device.
- Firefox and some mobile browsers: Speech recognition may not be available by default.

ShramSetu detects browser support and provides typed or sample-phrase alternatives whenever speech recognition is unavailable.

### Regional Languages

The application supports the following language locale settings:

- English – `en-IN`
- Kannada – `kn-IN`
- Hindi – `hi-IN`
- Telugu – `te-IN`
- Tamil – `ta-IN`

Actual speech recognition and voice output availability depend on the browser, operating system, and installed voice packs. If a regional voice is unavailable, ShramSetu informs the user and provides a fallback rather than pretending microphone functionality is available.

---

## 10. Deployment

ShramSetu is deployed using the following platforms:

| Component | Platform | Deployment |
|---|---|---|
| Frontend | Render | Static Site |
| Backend | Render | Web Service |
| Database | TiDB Cloud Starter | MySQL-compatible cloud database |
| Source Code | GitHub | Version control |

### Live Deployment Links

- **Frontend:** https://shramsetu-frontend.onrender.com/
- **Backend Health Check:** https://shramsetu-backend-sttk.onrender.com/api/health
- **GitHub Repository:** https://github.com/Likithaa057/ShramSetu

**Deployment Notes:**
- The frontend communicates with the Spring Boot backend through the configured API base URL.
- The backend connects to the TiDB Cloud database using a secure database connection.
- Render's free web services may sleep after inactivity, so the first backend request can take additional time to respond.
- Cloud database usage is subject to TiDB Cloud Starter plan limits.

---

## 11. Limitations & Future Improvements

### Current Limitations

- Worker authentication uses phone-number identification for hackathon demonstration rather than OTP/SMS verification.
- Speech extraction relies on local deterministic keyword and regex patterns rather than a cloud LLM. Phrasing outside common work, wage, and payment patterns may require manual editing.
- Speech recognition and voice output depend on browser and device support.
- ShramSetu records personal worker logs only; it does not verify employer identities, guarantee payments, or provide legal representation.

### Future Improvements

- SMS OTP login.
- Offline-first Progressive Web App (PWA) with IndexedDB synchronization for low-connectivity worksites.
- Shareable WhatsApp and PDF work agreement receipts in regional languages.
- Optional speech-to-text models for noisy construction environments and regional dialects.
- Additional language support.

---

## 12. Project Goal

ShramSetu aims to make employment records and wage tracking easier for informal workers through simple, accessible, and multilingual technology.

**Our goal is simple: Every worker deserves clear records of their work and wages.**

---

