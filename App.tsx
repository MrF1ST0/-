
import React from 'react';
import { GeneratorTab } from './components/GeneratorTab';
import { ArchiveTab } from './components/ArchiveTab';
import { SettingsTab } from './components/SettingsTab';
import { ResumeTab } from './components/ResumeTab';
import { HowItWorksTab } from './components/HowItWorksTab';
import { ProjectPlanTab } from './components/ProjectPlanTab';
import { useLocalStorage } from './hooks/useLocalStorage';
import { AppTab, type ArchivedVacancy, type AppSettings, AnalysisResult, CompanyInfo, AssistantAdvice, type ResumeEntry } from './types';
import { ArchiveIcon, CogIcon, DocumentPlusIcon, UserCircleIcon, QuestionMarkCircleIcon, ClipboardListIcon } from './components/icons/Icons';
import { ProcessLogProvider } from './contexts/ProcessLogContext';
import { ProcessLogToast } from './components/ProcessLogToast';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useLocalStorage<AppTab>('activeTab', AppTab.GENERATOR);
  const [archivedVacancies, setArchivedVacancies] = useLocalStorage<ArchivedVacancy[]>('archivedVacancies', []);
  
  // New multi-resume state
  const [resumeEntries, setResumeEntries] = useLocalStorage<ResumeEntry[]>('resumeEntries', []);
  const [selectedMainResumeId, setSelectedMainResumeId] = useLocalStorage<string | null>('selectedMainResumeId', null);
  const [selectedSuppResumeId, setSelectedSuppResumeId] = useLocalStorage<string | null>('selectedSuppResumeId', null);
  
  const [settings, setSettings] = useLocalStorage<AppSettings>('appSettings', {
    tone: 'Формальный',
    examples: '',
    instructions: 'Всегда будь профессиональным и кратким. Выделяй ключевые достижения кандидата, соответствующие описанию вакансии. Начинай с сильного вступления и заканчивай четким призывом к действию.',
    customRules: '', 
  });

  // State lifted from GeneratorTab for persistence across tabs and sessions
  const [vacancyText, setVacancyText] = useLocalStorage<string>('vacancyText', '');
  const [companyUrl, setCompanyUrl] = useLocalStorage<string>('companyUrl', '');
  const [companyDescription, setCompanyDescription] = useLocalStorage<string>('companyDescription', '');
  const [vacancyUrlInput, setVacancyUrlInput] = useLocalStorage<string>('vacancyUrlInput', '');
  const [keyAccents, setKeyAccents] = useLocalStorage<string>('keyAccents', '');
  const [partialVacancyData, setPartialVacancyData] = useLocalStorage<{ jobTitle: string, companyName: string } | null>('partialVacancyData', null);
  
  // These states are for the current analysis session and ARE NOW PERSISTED
  const [analysisResult, setAnalysisResult] = useLocalStorage<AnalysisResult | null>('generator_analysisResult', null);
  const [generatedLetter, setGeneratedLetter] = useLocalStorage<string>('generator_generatedLetter', '');
  const [companyInfo, setCompanyInfo] = useLocalStorage<CompanyInfo | null>('generator_companyInfo', null);
  const [assistantAdvice, setAssistantAdvice] = useLocalStorage<AssistantAdvice | null>('generator_assistantAdvice', null);
  const [aiCommentary, setAiCommentary] = useLocalStorage<string>('generator_aiCommentary', '');

  const updateVacancyInArchive = (vacancyId: string, updates: Partial<ArchivedVacancy>) => {
    setArchivedVacancies(prev => prev.map(v => v.id === vacancyId ? { ...v, ...updates } : v));
  };

  const TabButton: React.FC<{ tab: AppTab; icon: React.ReactNode; children: React.ReactNode }> = ({ tab, icon, children }) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
        activeTab === tab
          ? 'bg-indigo-600 text-white'
          : 'text-gray-300 hover:bg-gray-700 hover:text-white'
      }`}
    >
      {icon}
      {children}
    </button>
  );

  // Derived state for resume texts
  const selectedMainResume = resumeEntries.find(r => r.id === selectedMainResumeId);
  const selectedSuppResume = resumeEntries.find(r => r.id === selectedSuppResumeId);
  const resumeText = selectedMainResume?.text || '';
  const supplementaryResumeText = selectedSuppResume?.text || '';

  return (
    <ProcessLogProvider>
      <div className="min-h-screen bg-gray-900 text-gray-100 font-sans">
        <div className="container mx-auto p-4 md:p-8">
          <header className="mb-8">
            <h1 className="text-4xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
              AI Ассистент для сопроводительных писем
            </h1>
            <p className="text-center text-gray-400 mt-2">
              Ваш интеллектуальный партнер в создании идеального отклика на вакансию.
            </p>
          </header>

          <nav className="flex justify-center items-center p-2 mb-8 bg-gray-800 rounded-lg shadow-md space-x-1 md:space-x-2 flex-wrap">
            <TabButton tab={AppTab.GENERATOR} icon={<DocumentPlusIcon />}>Новый анализ</TabButton>
            <TabButton tab={AppTab.ARCHIVE} icon={<ArchiveIcon />}>Архив Вакансий</TabButton>
            <TabButton tab={AppTab.RESUME} icon={<UserCircleIcon />}>Моё Резюме</TabButton>
            <TabButton tab={AppTab.SETTINGS} icon={<CogIcon />}>Параметры</TabButton>
            <TabButton tab={AppTab.HOW_IT_WORKS} icon={<QuestionMarkCircleIcon />}>Как это работает</TabButton>
            <TabButton tab={AppTab.PROJECT_PLAN} icon={<ClipboardListIcon />}>План проекта</TabButton>
          </nav>

          <main>
            {activeTab === AppTab.GENERATOR && (
              <GeneratorTab 
                settings={settings}
                resumeText={resumeText}
                supplementaryResumeText={supplementaryResumeText}
                onAddToArchive={(vacancy) => setArchivedVacancies(prev => [vacancy, ...prev])}
                onUpdateArchive={updateVacancyInArchive}
                // Pass state and setters for controlled components
                vacancyText={vacancyText}
                setVacancyText={setVacancyText}
                companyUrl={companyUrl}
                setCompanyUrl={setCompanyUrl}
                companyDescription={companyDescription}
                setCompanyDescription={setCompanyDescription}
                vacancyUrlInput={vacancyUrlInput}
                setVacancyUrlInput={setVacancyUrlInput}
                keyAccents={keyAccents}
                setKeyAccents={setKeyAccents}
                partialVacancyData={partialVacancyData}
                setPartialVacancyData={setPartialVacancyData}
                // Pass output state
                analysisResult={analysisResult}
                setAnalysisResult={setAnalysisResult}
                generatedLetter={generatedLetter}
                setGeneratedLetter={setGeneratedLetter}
                companyInfo={companyInfo}
                setCompanyInfo={setCompanyInfo}
                assistantAdvice={assistantAdvice}
                setAssistantAdvice={setAssistantAdvice}
                aiCommentary={aiCommentary}
                setAiCommentary={setAiCommentary}
                // Pass resume management state
                resumeEntries={resumeEntries}
                selectedMainResumeId={selectedMainResumeId}
                setSelectedMainResumeId={setSelectedMainResumeId}
                selectedSuppResumeId={selectedSuppResumeId}
                setSelectedSuppResumeId={setSelectedSuppResumeId}
              />
            )}
            {activeTab === AppTab.ARCHIVE && (
              <ArchiveTab 
                vacancies={archivedVacancies}
                setVacancies={setArchivedVacancies}
                resumeText={resumeText} 
                supplementaryResumeText={supplementaryResumeText} 
                settings={settings}
                onUpdateVacancy={updateVacancyInArchive}
              />
            )}
            {activeTab === AppTab.RESUME && (
              <ResumeTab
                resumeEntries={resumeEntries}
                setResumeEntries={setResumeEntries}
              />
            )}
            {activeTab === AppTab.SETTINGS && (
              <SettingsTab 
                settings={settings}
                setSettings={setSettings}
              />
            )}
            {activeTab === AppTab.HOW_IT_WORKS && <HowItWorksTab />}
            {activeTab === AppTab.PROJECT_PLAN && <ProjectPlanTab />}
          </main>
        </div>
        <ProcessLogToast />
      </div>
    </ProcessLogProvider>
  );
};

export default App;
