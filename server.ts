import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';

const PORT = Number(process.env.PORT || 3000);
const SPRING_BOOT_URL = process.env.SPRING_BOOT_URL?.trim();

const app = express();
app.use(express.json({ limit: '1mb' }));

// If an external Spring Boot backend URL is configured, proxy /api/* directly to Spring Boot
if (SPRING_BOOT_URL) {
  app.use('/api', async (req: Request, res: Response) => {
    try {
      const targetUrl = `${SPRING_BOOT_URL.replace(/\/$/, '')}/api${req.url}`;
      const response = await fetch(targetUrl, {
        method: req.method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: ['GET', 'HEAD'].includes(req.method) ? undefined : JSON.stringify(req.body),
      });
      const text = await response.text();
      res.status(response.status);
      const contentType = response.headers.get('content-type');
      if (contentType) res.setHeader('Content-Type', contentType);
      res.send(text);
    } catch (err) {
      res.status(502).json({
        error: 'Unable to reach configured Spring Boot backend.',
        details: err instanceof Error ? err.message : 'Unknown proxy error',
      });
    }
  });
} else {
  // AI Studio live preview persistence layer (mirrors Spring Boot + MySQL schema & logic)
  const dbPath = path.resolve(process.cwd(), 'shramsetu_preview.db');
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS workers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      work_type TEXT NOT NULL,
      language TEXT NOT NULL,
      daily_wage REAL NOT NULL,
      location TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      worker_id INTEGER NOT NULL,
      employer_name TEXT,
      job_title TEXT NOT NULL,
      daily_wage REAL NOT NULL,
      start_date TEXT,
      expected_duration INTEGER,
      working_hours TEXT,
      responsibilities TEXT,
      payment_date TEXT,
      payment_terms TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (worker_id) REFERENCES workers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS workdays (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id INTEGER NOT NULL,
      completed_days INTEGER NOT NULL,
      work_date TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      payment_date TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'CASH',
      notes TEXT,
      client_request_id TEXT UNIQUE,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
    );
  `);

  const RECORD_DISCLAIMER =
    'ShramSetu helps you keep your own personal work and wage records. It does not independently verify employer statements, provide legal advice, or guarantee legal enforcement.';

  interface WorkerRow {
    id: number;
    name: string;
    phone: string;
    work_type: string;
    language: string;
    daily_wage: number;
    location: string | null;
    created_at: string;
  }

  interface JobRow {
    id: number;
    worker_id: number;
    employer_name: string | null;
    job_title: string;
    daily_wage: number;
    start_date: string | null;
    expected_duration: number | null;
    working_hours: string | null;
    responsibilities: string | null;
    payment_date: string | null;
    payment_terms: string | null;
    status: string;
    created_at: string;
  }

  interface WorkdayRow {
    id: number;
    job_id: number;
    completed_days: number;
    work_date: string;
    notes: string | null;
    created_at: string;
  }

  interface PaymentRow {
    id: number;
    job_id: number;
    amount: number;
    payment_date: string;
    payment_method: string;
    notes: string | null;
    client_request_id: string | null;
    created_at: string;
  }

  function mapWorker(row: WorkerRow) {
    return {
      id: row.id,
      name: row.name,
      phone: row.phone,
      workType: row.work_type,
      language: row.language,
      dailyWage: Number(row.daily_wage),
      location: row.location,
      createdAt: row.created_at,
    };
  }

  function mapJob(row: JobRow) {
    return {
      id: row.id,
      workerId: row.worker_id,
      employerName: row.employer_name,
      jobTitle: row.job_title,
      dailyWage: Number(row.daily_wage),
      startDate: row.start_date,
      expectedDuration: row.expected_duration,
      workingHours: row.working_hours,
      responsibilities: row.responsibilities,
      paymentDate: row.payment_date,
      paymentTerms: row.payment_terms,
      status: row.status,
      createdAt: row.created_at,
    };
  }

  function mapWorkday(row: WorkdayRow) {
    return {
      id: row.id,
      jobId: row.job_id,
      completedDays: row.completed_days,
      workDate: row.work_date,
      notes: row.notes,
      createdAt: row.created_at,
    };
  }

  function mapPayment(row: PaymentRow) {
    return {
      id: row.id,
      jobId: row.job_id,
      amount: Number(row.amount),
      paymentDate: row.payment_date,
      paymentMethod: row.payment_method,
      notes: row.notes,
      clientRequestId: row.client_request_id,
      createdAt: row.created_at,
    };
  }

  function roundMoney(value: number) {
    return Math.round(value * 100) / 100;
  }

  function analyzeEmploymentTerms(job: ReturnType<typeof mapJob>) {
    const warnings: Array<{ code: string; title: string; explanation: string; severity: string }> = [];
    if (!job.dailyWage || job.dailyWage <= 0) {
      warnings.push({
        code: 'UNCLEAR_DAILY_WAGE',
        title: 'Daily wage is unclear',
        explanation:
          'No valid daily wage amount is written for this job. Ask and record the exact daily wage in rupees before starting work.',
        severity: 'HIGH',
      });
    }
    if (!job.paymentDate && (!job.paymentTerms || !job.paymentTerms.trim())) {
      warnings.push({
        code: 'MISSING_PAYMENT_DATE',
        title: 'Missing payment date',
        explanation:
          'No agreed payment date or payment schedule is recorded. Writing down when you will be paid helps prevent confusion later.',
        severity: 'HIGH',
      });
    }
    if (!job.workingHours || !job.workingHours.trim()) {
      warnings.push({
        code: 'MISSING_WORKING_HOURS',
        title: 'Missing working hours',
        explanation:
          'Daily working hours (for example, 9 AM to 6 PM or 8 hours/day) are not written. Agreeing on hours helps avoid unpaid extra work.',
        severity: 'MEDIUM',
      });
    }
    if (!job.responsibilities || !job.responsibilities.trim()) {
      warnings.push({
        code: 'UNCLEAR_RESPONSIBILITIES',
        title: 'Unclear job responsibilities',
        explanation:
          'The specific tasks you are hired to do are not listed. Writing down the work scope helps avoid disputes about extra tasks.',
        severity: 'MEDIUM',
      });
    }
    if (!job.employerName || !job.employerName.trim() || !job.expectedDuration) {
      warnings.push({
        code: 'INCOMPLETE_EMPLOYMENT_INFO',
        title: 'Incomplete employment details',
        explanation:
          'Employer or contractor name or expected number of workdays is missing. Adding these makes your personal work log more complete.',
        severity: 'LOW',
      });
    }
    return warnings;
  }

  function computeJobSummary(jobRow: JobRow) {
    const job = mapJob(jobRow);
    const workdays = db
      .prepare('SELECT * FROM workdays WHERE job_id = ? ORDER BY work_date DESC, id DESC')
      .all(job.id) as unknown as WorkdayRow[];
    const payments = db
      .prepare('SELECT * FROM payments WHERE job_id = ? ORDER BY payment_date DESC, id DESC')
      .all(job.id) as unknown as PaymentRow[];

    const totalCompletedDays = workdays.reduce(
      (sum, w) => sum + (w.completed_days > 0 ? w.completed_days : 0),
      0
    );
    const expectedEarnings = roundMoney(job.dailyWage * totalCompletedDays);
    const totalReceivedPayments = roundMoney(
      payments.reduce((sum, p) => sum + (p.amount > 0 ? Number(p.amount) : 0), 0)
    );
    const diff = roundMoney(expectedEarnings - totalReceivedPayments);
    const isOverpaid = diff < 0;
    const outstandingAmount = isOverpaid ? 0 : diff;
    const overpaidAmount = isOverpaid ? roundMoney(Math.abs(diff)) : 0;

    return {
      job,
      totalCompletedDays,
      expectedEarnings,
      totalReceivedPayments,
      outstandingAmount,
      overpaidAmount,
      isOverpaid,
      overpaymentExplanation: isOverpaid
        ? `You have received ₹${overpaidAmount.toLocaleString('en-IN')} more than your completed workdays' earnings so far. This extra amount may be an advance for upcoming workdays.`
        : null,
      termWarnings: analyzeEmploymentTerms(job),
      disclaimer: RECORD_DISCLAIMER,
    };
  }

  function parseSpeechText(rawText: string, language?: string, mode?: string) {
    const text = (rawText || '').trim();
    const lower = text.toLowerCase();
    const effectiveMode = (mode || 'AUTO').toUpperCase();

    const workTypeKeywords: Array<[string, string]> = [
      ['electrician', 'Electrician'],
      ['electrical', 'Electrician'],
      ['wiring', 'Electrician'],
      ['बिजली', 'Electrician'],
      ['इलेक्ट्रीशियन', 'Electrician'],
      ['ಎಲೆಕ್ಟ್ರಿಷಿಯನ್', 'Electrician'],
      ['ఎలక్ట్రీషియన్', 'Electrician'],
      ['எலக்ட்ரீஷியன்', 'Electrician'],
      ['plumber', 'Plumber'],
      ['plumbing', 'Plumber'],
      ['pipe', 'Plumber'],
      ['नल', 'Plumber'],
      ['प्लंबर', 'Plumber'],
      ['ಪ್ಲಂಬರ್', 'Plumber'],
      ['ప్లంబర్', 'Plumber'],
      ['பிளம்பர்', 'Plumber'],
      ['painter', 'Painter'],
      ['painting', 'Painter'],
      ['पेंटर', 'Painter'],
      ['ಪೇಂಟರ್', 'Painter'],
      ['పెయింటర్', 'Painter'],
      ['பெயிண்டர்', 'Painter'],
      ['carpenter', 'Carpenter'],
      ['woodwork', 'Carpenter'],
      ['बढ़ई', 'Carpenter'],
      ['कारपेंटर', 'Carpenter'],
      ['ಬಡಗಿ', 'Carpenter'],
      ['కార్పెంటర్', 'Carpenter'],
      ['தச்சர்', 'Carpenter'],
      ['construction', 'Construction worker'],
      ['mason', 'Construction worker'],
      ['labour', 'Construction worker'],
      ['labor', 'Construction worker'],
      ['मजदूर', 'Construction worker'],
      ['मिस्त्री', 'Construction worker'],
      ['ಕಟ್ಟಡ', 'Construction worker'],
      ['కూలి', 'Construction worker'],
      ['கட்டுமான', 'Construction worker'],
      ['domestic', 'Domestic worker'],
      ['housekeeping', 'Domestic worker'],
      ['cleaning', 'Domestic worker'],
      ['cooking', 'Domestic worker'],
      ['घरेलू', 'Domestic worker'],
      ['ಮನೆಗೆಲಸ', 'Domestic worker'],
      ['ఇంటి పని', 'Domestic worker'],
      ['வீட்டு வேலை', 'Domestic worker'],
    ];

    let workType: string | null = null;
    for (const [kw, label] of workTypeKeywords) {
      if (lower.includes(kw)) {
        workType = label;
        break;
      }
    }

    const hasPaymentVerb =
      lower.includes('received') ||
      lower.includes('got paid') ||
      lower.includes('paid me') ||
      lower.includes('मिले') ||
      lower.includes('मिला') ||
      lower.includes('प्राप्त') ||
      lower.includes('ಬಂದಿದೆ') ||
      lower.includes('ಸಿಕ್ಕಿದೆ') ||
      lower.includes('వచ్చాయి') ||
      lower.includes('பெற்றேன்');
    const hasWageCue =
      lower.includes('daily wage') ||
      lower.includes('per day') ||
      lower.includes('wage is') ||
      lower.includes('मजदूरी') ||
      lower.includes('ದಿನಗೂಲಿ') ||
      lower.includes('కూలీ') ||
      lower.includes('தினக்கூலி');

    const wageMatch = text.match(
      /(?:daily\s+wage\s+(?:is|of)?|wage\s+(?:is|of)?|rate\s+(?:is|of)?|रुपये|रुपए|రూపాయలు|ರೂಪಾಯಿ|ரூபாய்|rs\.?|inr|₹)\s*(\d{2,6})|(\d{2,6})\s*(?:rupees|rs\.?|inr|रुपये|रुपए|రూపాయలు|ರೂಪಾಯಿ|ரூபாய்)(?:\s*(?:per\s+day|daily|a\s+day))?/i
    );
    const dailyWage = hasPaymentVerb && !hasWageCue ? null : wageMatch ? Number(wageMatch[1] || wageMatch[2]) : null;

    const durationMatch = text.match(
      /(?:for|duration\s+of|about)?\s*(\d{1,3})\s*(?:days|day|दिन|दिनों|ದಿನ|ದಿನಗಳು|రోజులు|நாட்கள்)/i
    );
    const durationDays = durationMatch ? Number(durationMatch[1]) : null;

    const completedMatch = text.match(
      /(?:completed|worked|finished|did|done|किया|किए|पूरे|ಮಾಡಿದೆ|ಮುಗಿಸಿದೆ|పూర్తి|చేసాను|முடித்தேன்)\s*(\d{1,3})\s*(?:working\s+days|workdays|days|day|दिन|ದಿನ|రోజులు|நாட்கள்)?|(\d{1,3})\s*(?:working\s+days|workdays|days\s+completed|days\s+worked|दिन\s+काम|ದಿನ\s+ಕೆಲಸ)/i
    );
    const completedDays = completedMatch ? Number(completedMatch[1] || completedMatch[2]) : null;

    const paymentMatch = text.match(
      /(?:received|got|paid|payment\s+of|मिले|मिला|प्राप्त|ಬಂದಿದೆ|ಸಿಕ್ಕಿದೆ|వచ్చాయి|பெற்றேன்)\s*(?:rs\.?|₹|inr)?\s*(\d{1,7})|(\d{1,7})\s*(?:rupees|rs\.?|रुपये|रुपए|రూపాయలు|ರೂಪಾಯಿ|ரூபாய்)\s*(?:received|got|paid|मिले|ಬಂದಿದೆ|వచ్చాయి|பெற்றேன்)?/i
    );
    const paymentAmount =
      hasPaymentVerb || effectiveMode === 'PAYMENT'
        ? paymentMatch
          ? Number(paymentMatch[1] || paymentMatch[2])
          : null
        : null;

    let intent = 'JOB';
    if (effectiveMode === 'JOB' || effectiveMode === 'WORKDAY' || effectiveMode === 'PAYMENT') {
      intent = effectiveMode;
    } else if (paymentAmount !== null && dailyWage === null) {
      intent = 'PAYMENT';
    } else if (completedDays !== null && dailyWage === null && workType === null) {
      intent = 'WORKDAY';
    } else if (workType !== null || dailyWage !== null || durationDays !== null) {
      intent = 'JOB';
    } else if (
      lower.includes('received') ||
      lower.includes('got paid') ||
      lower.includes('paid me') ||
      lower.includes('मिले') ||
      lower.includes('मिला') ||
      lower.includes('ಬಂದಿದೆ') ||
      lower.includes('వచ్చాయి') ||
      lower.includes('பெற்றேன்')
    ) {
      intent = 'PAYMENT';
    } else if (
      lower.includes('working days') ||
      lower.includes('workdays') ||
      lower.includes('किया') ||
      lower.includes('ಮಾಡಿದೆ') ||
      lower.includes('పూర్తి') ||
      lower.includes('முடித்தேன்')
    ) {
      intent = 'WORKDAY';
    }

    const hoursMatch = text.match(/(\d{1,2})\s*(?:hours|hour|hrs|hr|घंटे|ಗಂಟೆ|గంటలు|மணி)/i);
    const workingHours = hoursMatch ? `${hoursMatch[1]} hours/day` : null;

    const employerMatch = text.match(
      /(?:employer|contractor|owner|boss|under|for\s+mr\.?|for\s+ms\.?|with)\s+([A-Za-z][A-Za-z\s]{1,40}?)(?:\s+(?:for|at|on|daily|wage|with|\.|,)|$)/i
    );
    const employerName = employerMatch ? employerMatch[1].trim() : null;

    let paymentTerms: string | null = null;
    if (
      lower.includes('after the work is completed') ||
      lower.includes('after work') ||
      lower.includes('on completion')
    ) {
      paymentTerms = 'After work is completed';
    } else if (lower.includes('every week') || lower.includes('weekly')) {
      paymentTerms = 'Weekly payment';
    } else if (lower.includes('every day') || lower.includes('daily')) {
      paymentTerms = 'Daily payment';
    } else if (lower.includes('monthly') || lower.includes('end of month')) {
      paymentTerms = 'Monthly payment';
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    let paymentDate: string | null = null;
    if (
      lower.includes('today') ||
      lower.includes('आज') ||
      lower.includes('ಇಂದು') ||
      lower.includes('ఈరోజు') ||
      lower.includes('இன்று')
    ) {
      paymentDate = todayStr;
    } else if (lower.includes('tomorrow') || lower.includes('कल')) {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      paymentDate = d.toISOString().slice(0, 10);
    } else if (lower.includes('yesterday')) {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      paymentDate = d.toISOString().slice(0, 10);
    }

    const jobTitle = workType ? `${workType} Work` : null;
    const responsibilities =
      lower.includes('wiring') ||
      lower.includes('switch') ||
      lower.includes('painting') ||
      lower.includes('plumbing') ||
      lower.includes('repair') ||
      lower.includes('brick') ||
      lower.includes('plaster') ||
      lower.includes('furniture') ||
      lower.includes('cleaning')
        ? text
        : null;

    const missingFields: string[] = [];
    if (intent === 'JOB') {
      if (!workType) missingFields.push('workType');
      if (!dailyWage) missingFields.push('dailyWage');
      if (!durationDays) missingFields.push('expectedDuration');
      if (!paymentDate && !paymentTerms) missingFields.push('paymentDate');
      if (!workingHours) missingFields.push('workingHours');
    } else if (intent === 'WORKDAY') {
      if (!completedDays) missingFields.push('completedDays');
    } else if (intent === 'PAYMENT') {
      if (!paymentAmount) missingFields.push('amount');
      if (!paymentDate) missingFields.push('paymentDate');
    }

    return {
      intent,
      originalText: text,
      language: language || 'en-IN',
      workType,
      jobTitle,
      dailyWage,
      durationDays,
      completedDays,
      paymentAmount,
      paymentTerms,
      paymentDate,
      employerName,
      workingHours,
      responsibilities,
      missingFields,
      parserNote:
        'Extracted using local deterministic rule-based speech parsing. Please review and confirm before saving.',
    };
  }

  const phoneRegex = /^[6-9]\d{9}$/;

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'UP',
      service: 'shramsetu-preview-host',
      database: 'sqlite-preview',
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/workers/register', (req: Request, res: Response) => {
    const { name, phone, workType, language, dailyWage, location } = req.body || {};
    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    }
    const cleanPhone = String(phone || '').trim();
    if (!phoneRegex.test(cleanPhone)) {
      return res
        .status(400)
        .json({ error: 'Enter a valid 10-digit Indian mobile number starting with 6-9.' });
    }
    if (!workType || !String(workType).trim()) {
      return res.status(400).json({ error: 'Work type is required.' });
    }
    const wageNum = Number(dailyWage);
    if (!Number.isFinite(wageNum) || wageNum < 50 || wageNum > 100000) {
      return res.status(400).json({ error: 'Daily wage must be between ₹50 and ₹1,00,000.' });
    }

    const existing = db.prepare('SELECT id FROM workers WHERE phone = ?').get(cleanPhone) as
      | { id: number }
      | undefined;
    if (existing) {
      return res
        .status(409)
        .json({ error: 'A worker account with this phone number already exists. Please use Worker Login.' });
    }

    const info = db
      .prepare(
        'INSERT INTO workers (name, phone, work_type, language, daily_wage, location) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(
        String(name).trim(),
        cleanPhone,
        String(workType).trim(),
        String(language || 'en-IN').trim(),
        wageNum,
        location ? String(location).trim() : null
      );

    const created = db
      .prepare('SELECT * FROM workers WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as unknown as WorkerRow;
    return res.status(201).json(mapWorker(created));
  });

  app.post('/api/workers/login', (req: Request, res: Response) => {
    const cleanPhone = String(req.body?.phone || '').trim();
    if (!phoneRegex.test(cleanPhone)) {
      return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' });
    }
    const row = db.prepare('SELECT * FROM workers WHERE phone = ?').get(cleanPhone) as unknown as
      | WorkerRow
      | undefined;
    if (!row) {
      return res
        .status(404)
        .json({ error: 'No worker profile found for that phone number. Please register first.' });
    }
    return res.json(mapWorker(row));
  });

  app.post('/api/workers/demo', (_req: Request, res: Response) => {
    const demoPhone = '9876543210';
    let worker = db.prepare('SELECT * FROM workers WHERE phone = ?').get(demoPhone) as unknown as
      | WorkerRow
      | undefined;
    if (!worker) {
      const info = db
        .prepare(
          'INSERT INTO workers (name, phone, work_type, language, daily_wage, location) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .run('Ramesh Gowda', demoPhone, 'Electrician', 'en-IN', 800, 'Bengaluru, Karnataka');
      const workerId = Number(info.lastInsertRowid);
      worker = db.prepare('SELECT * FROM workers WHERE id = ?').get(workerId) as unknown as WorkerRow;

      const today = new Date();
      const d1 = new Date(today);
      d1.setDate(today.getDate() - 6);
      const payDate = new Date(today);
      payDate.setDate(today.getDate() + 4);

      const job1 = db
        .prepare(
          'INSERT INTO jobs (worker_id, employer_name, job_title, daily_wage, start_date, expected_duration, working_hours, responsibilities, payment_date, payment_terms, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )
        .run(
          workerId,
          'Sri Sai Contractors',
          'Apartment House Wiring',
          800,
          d1.toISOString().slice(0, 10),
          10,
          '9 AM to 6 PM',
          'Main board wiring, fan and switchboard installation across 2 floors',
          payDate.toISOString().slice(0, 10),
          'After work is completed',
          'ACTIVE'
        );
      const job1Id = Number(job1.lastInsertRowid);
      db.prepare('INSERT INTO workdays (job_id, completed_days, work_date, notes) VALUES (?, ?, ?, ?)').run(
        job1Id,
        5,
        today.toISOString().slice(0, 10),
        'First floor and kitchen wiring completed'
      );
      db.prepare(
        'INSERT INTO payments (job_id, amount, payment_date, payment_method, notes, client_request_id) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(job1Id, 2000, today.toISOString().slice(0, 10), 'UPI', 'Partial advance payment', 'demo-pay-1');

      // Second job intentionally missing working hours & payment date to showcase Employment Term Explanation
      db.prepare(
        'INSERT INTO jobs (worker_id, employer_name, job_title, daily_wage, start_date, expected_duration, working_hours, responsibilities, payment_date, payment_terms, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(
        workerId,
        null,
        'Shop Lighting Repair',
        750,
        today.toISOString().slice(0, 10),
        3,
        null,
        null,
        null,
        null,
        'ACTIVE'
      );
    }
    return res.json(mapWorker(worker));
  });

  app.get('/api/workers/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT * FROM workers WHERE id = ?').get(id) as unknown as
      | WorkerRow
      | undefined;
    if (!row) return res.status(404).json({ error: 'Worker not found.' });
    return res.json(mapWorker(row));
  });

  app.put('/api/workers/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM workers WHERE id = ?').get(id) as unknown as
      | WorkerRow
      | undefined;
    if (!existing) return res.status(404).json({ error: 'Worker not found.' });

    const { name, workType, language, dailyWage, location } = req.body || {};
    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    }
    const wageNum = Number(dailyWage);
    if (!Number.isFinite(wageNum) || wageNum < 50 || wageNum > 100000) {
      return res.status(400).json({ error: 'Daily wage must be between ₹50 and ₹1,00,000.' });
    }

    db.prepare(
      'UPDATE workers SET name = ?, work_type = ?, language = ?, daily_wage = ?, location = ? WHERE id = ?'
    ).run(
      String(name).trim(),
      String(workType || existing.work_type).trim(),
      String(language || existing.language).trim(),
      wageNum,
      location ? String(location).trim() : null,
      id
    );

    const updated = db.prepare('SELECT * FROM workers WHERE id = ?').get(id) as unknown as WorkerRow;
    return res.json(mapWorker(updated));
  });

  app.get('/api/workers/:id/dashboard', (req: Request, res: Response) => {
    const workerId = Number(req.params.id);
    const workerRow = db.prepare('SELECT * FROM workers WHERE id = ?').get(workerId) as unknown as
      | WorkerRow
      | undefined;
    if (!workerRow) return res.status(404).json({ error: 'Worker not found.' });

    const jobRows = db
      .prepare('SELECT * FROM jobs WHERE worker_id = ? ORDER BY created_at DESC, id DESC')
      .all(workerId) as unknown as JobRow[];

    const jobs = jobRows.map(computeJobSummary);
    const totalExpectedEarnings = roundMoney(jobs.reduce((s, j) => s + j.expectedEarnings, 0));
    const totalReceivedPayments = roundMoney(jobs.reduce((s, j) => s + j.totalReceivedPayments, 0));
    const totalOutstandingAmount = roundMoney(jobs.reduce((s, j) => s + j.outstandingAmount, 0));
    const totalOverpaidAmount = roundMoney(jobs.reduce((s, j) => s + j.overpaidAmount, 0));
    const totalCompletedDays = jobs.reduce((s, j) => s + j.totalCompletedDays, 0);

    const recentWorkdays = (
      db
        .prepare(
          'SELECT w.* FROM workdays w JOIN jobs j ON w.job_id = j.id WHERE j.worker_id = ? ORDER BY w.work_date DESC, w.id DESC LIMIT 10'
        )
        .all(workerId) as unknown as WorkdayRow[]
    ).map(mapWorkday);

    const recentPayments = (
      db
        .prepare(
          'SELECT p.* FROM payments p JOIN jobs j ON p.job_id = j.id WHERE j.worker_id = ? ORDER BY p.payment_date DESC, p.id DESC LIMIT 10'
        )
        .all(workerId) as unknown as PaymentRow[]
    ).map(mapPayment);

    return res.json({
      worker: mapWorker(workerRow),
      totalExpectedEarnings,
      totalReceivedPayments,
      totalOutstandingAmount,
      totalOverpaidAmount,
      totalCompletedDays,
      jobs,
      recentWorkdays,
      recentPayments,
    });
  });

  app.post('/api/jobs', (req: Request, res: Response) => {
    const {
      workerId,
      employerName,
      jobTitle,
      dailyWage,
      startDate,
      expectedDuration,
      workingHours,
      responsibilities,
      paymentDate,
      paymentTerms,
    } = req.body || {};

    const wId = Number(workerId);
    const worker = db.prepare('SELECT id FROM workers WHERE id = ?').get(wId);
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });

    if (!jobTitle || String(jobTitle).trim().length < 2) {
      return res.status(400).json({ error: 'Job title is required.' });
    }
    const wageNum = Number(dailyWage);
    if (!Number.isFinite(wageNum) || wageNum < 50 || wageNum > 100000) {
      return res.status(400).json({ error: 'Daily wage must be between ₹50 and ₹1,00,000.' });
    }
    const durationVal =
      expectedDuration !== undefined && expectedDuration !== null && expectedDuration !== ''
        ? Number(expectedDuration)
        : null;
    if (durationVal !== null && (!Number.isInteger(durationVal) || durationVal < 1 || durationVal > 3650)) {
      return res.status(400).json({ error: 'Expected duration must be between 1 and 3650 days.' });
    }

    const info = db
      .prepare(
        `INSERT INTO jobs (worker_id, employer_name, job_title, daily_wage, start_date, expected_duration, working_hours, responsibilities, payment_date, payment_terms, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`
      )
      .run(
        wId,
        employerName && String(employerName).trim() ? String(employerName).trim() : null,
        String(jobTitle).trim(),
        wageNum,
        startDate || new Date().toISOString().slice(0, 10),
        durationVal,
        workingHours && String(workingHours).trim() ? String(workingHours).trim() : null,
        responsibilities && String(responsibilities).trim() ? String(responsibilities).trim() : null,
        paymentDate || null,
        paymentTerms && String(paymentTerms).trim() ? String(paymentTerms).trim() : null
      );

    const created = db
      .prepare('SELECT * FROM jobs WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as unknown as JobRow;
    return res.status(201).json(mapJob(created));
  });

  app.get('/api/jobs/:workerId', (req: Request, res: Response) => {
    const workerId = Number(req.params.workerId);
    const worker = db.prepare('SELECT id FROM workers WHERE id = ?').get(workerId);
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });

    const rows = db
      .prepare('SELECT * FROM jobs WHERE worker_id = ? ORDER BY created_at DESC, id DESC')
      .all(workerId) as unknown as JobRow[];
    return res.json(rows.map(computeJobSummary));
  });

  app.get('/api/jobs/:jobId/summary', (req: Request, res: Response) => {
    const jobId = Number(req.params.jobId);
    const row = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId) as unknown as JobRow | undefined;
    if (!row) return res.status(404).json({ error: 'Job not found.' });
    return res.json(computeJobSummary(row));
  });

  app.patch('/api/jobs/:jobId/status', (req: Request, res: Response) => {
    const jobId = Number(req.params.jobId);
    const status = String(req.body?.status || '').toUpperCase();
    if (!['ACTIVE', 'COMPLETED', 'PAUSED'].includes(status)) {
      return res.status(400).json({ error: 'Status must be ACTIVE, COMPLETED, or PAUSED.' });
    }
    const row = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId) as unknown as JobRow | undefined;
    if (!row) return res.status(404).json({ error: 'Job not found.' });
    db.prepare('UPDATE jobs SET status = ? WHERE id = ?').run(status, jobId);
    const updated = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId) as unknown as JobRow;
    return res.json(mapJob(updated));
  });

  app.post('/api/workdays', (req: Request, res: Response) => {
    const { jobId, completedDays, workDate, notes, confirmExceedDuration } = req.body || {};
    const jId = Number(jobId);
    const jobRow = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jId) as unknown as JobRow | undefined;
    if (!jobRow) return res.status(404).json({ error: 'Job not found.' });

    const days = Number(completedDays);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      return res.status(400).json({ error: 'Completed workdays must be an integer between 1 and 365.' });
    }

    const existingWorkdays = db
      .prepare('SELECT completed_days FROM workdays WHERE job_id = ?')
      .all(jId) as unknown as Array<{ completed_days: number }>;
    const currentTotal = existingWorkdays.reduce((s, w) => s + w.completed_days, 0);
    const newTotal = currentTotal + days;

    if (jobRow.expected_duration && newTotal > jobRow.expected_duration && !confirmExceedDuration) {
      return res.status(400).json({
        error: `Adding ${days} days brings total completed days to ${newTotal}, which exceeds the agreed duration of ${jobRow.expected_duration} days. Please confirm if you worked extra days.`,
        requiresDurationConfirmation: true,
      });
    }

    const info = db
      .prepare('INSERT INTO workdays (job_id, completed_days, work_date, notes) VALUES (?, ?, ?, ?)')
      .run(
        jId,
        days,
        workDate || new Date().toISOString().slice(0, 10),
        notes && String(notes).trim() ? String(notes).trim() : null
      );

    const created = db
      .prepare('SELECT * FROM workdays WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as unknown as WorkdayRow;
    return res.status(201).json(mapWorkday(created));
  });

  app.get('/api/workdays/:jobId', (req: Request, res: Response) => {
    const jobId = Number(req.params.jobId);
    const job = db.prepare('SELECT id FROM jobs WHERE id = ?').get(jobId);
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    const rows = db
      .prepare('SELECT * FROM workdays WHERE job_id = ? ORDER BY work_date DESC, id DESC')
      .all(jobId) as unknown as WorkdayRow[];
    return res.json(rows.map(mapWorkday));
  });

  app.post('/api/payments', (req: Request, res: Response) => {
    const { jobId, amount, paymentDate, paymentMethod, notes, clientRequestId } = req.body || {};
    const jId = Number(jobId);
    const job = db.prepare('SELECT id FROM jobs WHERE id = ?').get(jId);
    if (!job) return res.status(404).json({ error: 'Job not found.' });

    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0 || amt > 10000000) {
      return res.status(400).json({ error: 'Payment amount must be greater than ₹0.' });
    }

    const cleanReqId = clientRequestId && String(clientRequestId).trim() ? String(clientRequestId).trim() : null;
    if (cleanReqId) {
      const dup = db.prepare('SELECT id FROM payments WHERE client_request_id = ?').get(cleanReqId);
      if (dup) {
        return res.status(409).json({ error: 'This payment confirmation was already recorded.' });
      }
    }

    const info = db
      .prepare(
        'INSERT INTO payments (job_id, amount, payment_date, payment_method, notes, client_request_id) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(
        jId,
        amt,
        paymentDate || new Date().toISOString().slice(0, 10),
        paymentMethod && String(paymentMethod).trim() ? String(paymentMethod).trim().toUpperCase() : 'CASH',
        notes && String(notes).trim() ? String(notes).trim() : null,
        cleanReqId
      );

    const created = db
      .prepare('SELECT * FROM payments WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as unknown as PaymentRow;
    return res.status(201).json(mapPayment(created));
  });

  app.get('/api/payments/:jobId', (req: Request, res: Response) => {
    const jobId = Number(req.params.jobId);
    const job = db.prepare('SELECT id FROM jobs WHERE id = ?').get(jobId);
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    const rows = db
      .prepare('SELECT * FROM payments WHERE job_id = ? ORDER BY payment_date DESC, id DESC')
      .all(jobId) as unknown as PaymentRow[];
    return res.json(rows.map(mapPayment));
  });

  app.post('/api/voice/parse', (req: Request, res: Response) => {
    const { text, language, mode } = req.body || {};
    if (!text || !String(text).trim()) {
      return res.status(400).json({ error: 'Speech transcript text is required.' });
    }
    return res.json(parseSpeechText(String(text), language, mode));
  });
}

async function startServer() {
  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShramSetu server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
