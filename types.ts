
export enum AppTab {
  GENERATOR = 'Новый анализ',
  ARCHIVE = 'Архив Вакансий',
  RESUME = 'Моё Резюме',
  SETTINGS = 'Параметры',
  HOW_IT_WORKS = 'Как это работает',
  PROJECT_PLAN = 'План проекта',
}

export enum ApplicationStatus {
  DRAFT = 'Черновик',
  APPLIED = 'Отправлено, ждем ответа',
  TEST_TASK_RECEIVED = 'Получено тестовое, в работе',
  TEST_TASK_SUBMITTED = 'Тестовое отправлено, ждем фидбэк',
  INTERVIEW_SCHEDULED = 'Назначено собеседование',
  INTERVIEW_PASSED = 'Собеседование пройдено',
  OFFER_RECEIVED = 'Оффер получен',
  REJECTED = 'Отказ',
}

export interface MatchDetail {
  requirement: string; // Цитата из вакансии
  evidence: string;    // Цитата из резюме
}

export interface AnalysisResult {
  matchPercentage: number;
  salaryInfo: string;
  testTaskInfo: string;
  workConditions: string;
  codeWord?: string;
  matchAnalysis: {
    positive: MatchDetail[];
    disputable: MatchDetail[];
    negative: MatchDetail[];
  };
  jobResponsibilities: string[];
  // Added from top-level response for archival
  jobTitle: string; 
  companyName: string;
}

export interface ArchivedVacancy {
  id: string;
  companyName: string;
  jobTitle: string;
  status: ApplicationStatus;
  salaryInfo: string;
  analysisDate: string;
  coverLetter: string;
  aiCommentary?: string; // New: To store AI's commentary
  analysisResult: AnalysisResult;
  // Add original texts for re-analysis
  vacancyText: string;
  companyUrl: string;
  companyDescription: string;
  // Add advice persistence
  assistantAdvice?: AssistantAdvice | null;
}

export interface AppSettings {
  tone: 'Формальный' | 'Энергичный' | 'Дружелюбный';
  examples: string;
  instructions: string;
  customRules: string; // Новое поле для хранения правил пользователя
}

// New type for multi-resume feature
export interface ResumeEntry {
  id: string;
  name: string;
  text: string;
  type: 'main' | 'supplementary';
}


// New types for added features
export interface CompanyInsight {
  fact: string;
  source: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface CompanyInfo {
  summary: string;
  insights: CompanyInsight[];
}

export interface AssistantAdvice {
  fitAnalysis: string;
  pointsToClarify: string[];
  potentialRedFlags: string[];
}

// Types for Process Logger
export enum LogStatus {
  IN_PROGRESS = 'in_progress',
  SUCCESS = 'success',
  ERROR = 'error',
}

export interface LogEntry {
  id: number;
  message: string;
  status: LogStatus;
}
