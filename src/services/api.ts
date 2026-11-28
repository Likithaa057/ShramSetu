import type {
  Job,
  JobSummary,
  LanguageCode,
  Payment,
  VoiceParseResult,
  Workday,
  Worker,
  WorkerDashboard,
} from '../types/shramsetu';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error || data?.message || `Request failed (${res.status})`;
    const err = new Error(message) as Error & {
      status?: number;
      requiresDurationConfirmation?: boolean;
    };
    err.status = res.status;
    err.requiresDurationConfirmation = Boolean(data?.requiresDurationConfirmation);
    throw err;
  }
  return data as T;
}

export const api = {
  registerWorker(payload: {
    name: string;
    phone: string;
    workType: string;
    language: LanguageCode;
    dailyWage: number;
    location?: string;
  }): Promise<Worker> {
    return request<Worker>('/api/workers/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  loginWorker(phone: string): Promise<Worker> {
    return request<Worker>('/api/workers/login', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  },

  loadDemoWorker(): Promise<Worker> {
    return request<Worker>('/api/workers/demo', {
      method: 'POST',
    });
  },

  getWorker(id: number): Promise<Worker> {
    return request<Worker>(`/api/workers/${id}`);
  },

  updateWorker(
    id: number,
    payload: {
      name: string;
      workType: string;
      language: LanguageCode;
      dailyWage: number;
      location?: string;
    }
  ): Promise<Worker> {
    return request<Worker>(`/api/workers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  getDashboard(workerId: number): Promise<WorkerDashboard> {
    return request<WorkerDashboard>(`/api/workers/${workerId}/dashboard`);
  },

  createJob(payload: {
    workerId: number;
    employerName?: string;
    jobTitle: string;
    dailyWage: number;
    startDate?: string;
    expectedDuration?: number | null;
    workingHours?: string;
    responsibilities?: string;
    paymentDate?: string;
    paymentTerms?: string;
  }): Promise<Job> {
    return request<Job>('/api/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getJobs(workerId: number): Promise<JobSummary[]> {
    return request<JobSummary[]>(`/api/jobs/${workerId}`);
  },

  getJobSummary(jobId: number): Promise<JobSummary> {
    return request<JobSummary>(`/api/jobs/${jobId}/summary`);
  },

  updateJobStatus(jobId: number, status: 'ACTIVE' | 'COMPLETED' | 'PAUSED'): Promise<Job> {
    return request<Job>(`/api/jobs/${jobId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  recordWorkday(payload: {
    jobId: number;
    completedDays: number;
    workDate?: string;
    notes?: string;
    confirmExceedDuration?: boolean;
  }): Promise<Workday> {
    return request<Workday>('/api/workdays', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getWorkdays(jobId: number): Promise<Workday[]> {
    return request<Workday[]>(`/api/workdays/${jobId}`);
  },

  recordPayment(payload: {
    jobId: number;
    amount: number;
    paymentDate?: string;
    paymentMethod: string;
    notes?: string;
    clientRequestId?: string;
  }): Promise<Payment> {
    return request<Payment>('/api/payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getPayments(jobId: number): Promise<Payment[]> {
    return request<Payment[]>(`/api/payments/${jobId}`);
  },

  parseSpeech(payload: {
    text: string;
    language: LanguageCode;
    mode?: 'AUTO' | 'JOB' | 'WORKDAY' | 'PAYMENT';
  }): Promise<VoiceParseResult> {
    return request<VoiceParseResult>('/api/voice/parse', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
