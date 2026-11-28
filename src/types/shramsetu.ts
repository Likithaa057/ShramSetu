export type LanguageCode = 'en-IN' | 'kn-IN' | 'hi-IN' | 'te-IN' | 'ta-IN';

export type WorkCategory =
  | 'Construction worker'
  | 'Electrician'
  | 'Plumber'
  | 'Painter'
  | 'Carpenter'
  | 'Domestic worker'
  | 'Other';

export interface Worker {
  id: number;
  name: string;
  phone: string;
  workType: string;
  language: LanguageCode;
  dailyWage: number;
  location: string | null;
  createdAt: string;
}

export interface Job {
  id: number;
  workerId: number;
  employerName: string | null;
  jobTitle: string;
  dailyWage: number;
  startDate: string | null;
  expectedDuration: number | null;
  workingHours: string | null;
  responsibilities: string | null;
  paymentDate: string | null;
  paymentTerms: string | null;
  status: 'ACTIVE' | 'COMPLETED' | 'PAUSED';
  createdAt: string;
}

export interface Workday {
  id: number;
  jobId: number;
  completedDays: number;
  workDate: string;
  notes: string | null;
  createdAt: string;
}

export interface Payment {
  id: number;
  jobId: number;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  notes: string | null;
  clientRequestId: string | null;
  createdAt: string;
}

export interface TermWarning {
  code: string;
  title: string;
  explanation: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface JobSummary {
  job: Job;
  totalCompletedDays: number;
  expectedEarnings: number;
  totalReceivedPayments: number;
  outstandingAmount: number;
  overpaidAmount: number;
  isOverpaid: boolean;
  overpaymentExplanation: string | null;
  termWarnings: TermWarning[];
  disclaimer: string;
}

export interface WorkerDashboard {
  worker: Worker;
  totalExpectedEarnings: number;
  totalReceivedPayments: number;
  totalOutstandingAmount: number;
  totalOverpaidAmount: number;
  totalCompletedDays: number;
  jobs: JobSummary[];
  recentWorkdays: Workday[];
  recentPayments: Payment[];
}

export interface VoiceParseResult {
  intent: 'JOB' | 'WORKDAY' | 'PAYMENT';
  originalText: string;
  language: string;
  workType: string | null;
  jobTitle: string | null;
  dailyWage: number | null;
  durationDays: number | null;
  completedDays: number | null;
  paymentAmount: number | null;
  paymentTerms: string | null;
  paymentDate: string | null;
  employerName: string | null;
  workingHours: string | null;
  responsibilities: string | null;
  missingFields: string[];
  parserNote: string;
}

export type AppPage =
  | 'home'
  | 'register'
  | 'login'
  | 'dashboard'
  | 'voice'
  | 'new-job'
  | 'workdays'
  | 'payments'
  | 'wage-summary'
  | 'history'
  | 'profile';
