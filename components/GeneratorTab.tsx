
import React, { useState, useContext, useEffect } from 'react';
import { generateAnalysisAndCoverLetter, refineCoverLetter, getCompanyInsights, getAssistantAdvice, parseVacancyFromUrl, parseVacancyMetadataFromUrl } from '../services/geminiService';
// FIX: Import LogStatus enum to use its members instead of string literals.
import { AppSettings, ApplicationStatus, type ArchivedVacancy, CompanyInfo, AssistantAdvice, AnalysisResult, ResumeEntry, LogStatus } from '../types';
import { FileDropzone } from './FileDropzone';
import { Dashboard } from './Dashboard';
import { Spinner } from './Spinner';
import { CopyIcon, LightBulbIcon, QuestionMarkCircleIcon, ArchiveIcon as SaveIcon, SparklesIcon } from './icons/Icons';
import { Tooltip } from './Tooltip';
import { CompanyInsights } from './CompanyInsights';
import { AssistantAdviceBlock } from './AssistantAdviceBlock';
import { ProcessLogContext } from '../contexts/ProcessLogContext';
import { useLocalStorage } from '../hooks/useLocalStorage';


interface GeneratorTabProps {
  settings: AppSettings;
  resumeText: string;
  supplementaryResumeText: string;
  onAddToArchive: (vacancy: ArchivedVacancy) => void;
  onUpdateArchive: (id: string, updates: Partial<ArchivedVacancy>) => void;
  // State from App
  vacancyText: string;
  setVacancyText: (value: string) => void;
  companyUrl: string;
  setCompanyUrl: (value: string) => void;
  companyDescription: string;
  setCompanyDescription: (value: string) => void;
  vacancyUrlInput: string;
  setVacancyUrlInput: (value: string) => void;
  keyAccents: string;
  setKeyAccents: (value: string) => void;
  partialVacancyData: { jobTitle: string; companyName: string } | null;
  setPartialVacancyData: (value: { jobTitle: string; companyName: string } | null) => void;
  // Output state from App
  analysisResult: AnalysisResult | null;
  setAnalysisResult: (value: AnalysisResult | null) => void;
  generatedLetter: string;
  setGeneratedLetter: (value: string) => void;
  companyInfo: CompanyInfo | null;
  setCompanyInfo: (value: CompanyInfo | null) => void;
  assistantAdvice: AssistantAdvice | null;
  setAssistantAdvice: (value: AssistantAdvice | null) => void;
  aiCommentary: string;
  setAiCommentary: (value: string) => void;
  // Resume state
  resumeEntries: ResumeEntry[];
  selectedMainResumeId: string | null;
  setSelectedMainResumeId: (id: string | null) => void;
  selectedSuppResumeId: string | null;
  setSelectedSuppResumeId: (id: string | null) => void;
}

export const GeneratorTab: React.FC<GeneratorTabProps> = (props) => {
  const { 
    settings, resumeText, supplementaryResumeText, onAddToArchive, onUpdateArchive,
    vacancyText, setVacancyText, companyUrl, setCompanyUrl,
    companyDescription, setCompanyDescription, vacancyUrlInput, setVacancyUrlInput,
    keyAccents, setKeyAccents, partialVacancyData, setPartialVacancyData,
    analysisResult, setAnalysisResult, generatedLetter, setGeneratedLetter,
    companyInfo, setCompanyInfo, assistantAdvice, setAssistantAdvice, aiCommentary, setAiCommentary,
    resumeEntries, selectedMainResumeId, setSelectedMainResumeId, selectedSuppResumeId, setSelectedSuppResumeId
  } = props;
    
  const { addLogEntry } = useContext(ProcessLogContext);
  
  // Local, non-persistent state
  const [companyFile, setCompanyFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isParsingUrl, setIsParsingUrl] = useState(false);
  const [isManualInput, setIsManualInput] = useLocalStorage('isManualInput', false);
  const [isCompanyInfoLoading, setIsCompanyInfoLoading] = useState(false);
  const [isAdviceLoading, setIsAdviceLoading] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);
  const [showAdvice, setShowAdvice] = useState(false);
  const [isParsingCompanyDesc, setIsParsingCompanyDesc] = useState(false);
  const [isCurrentAnalysisSaved, setIsCurrentAnalysisSaved] = useState(false);
  const [refinementInput, setRefinementInput] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [libsLoaded, setLibsLoaded] = useState({ jspdf: false, docx: false });

  useEffect(() => {
    // Check for libraries on mount and interval
    const checkLibs = () => {
        setLibsLoaded({
            jspdf: typeof window.jspdf !== 'undefined',
            docx: typeof window.docx !== 'undefined',
        });
    };
    checkLibs();
    const interval = setInterval(checkLibs, 1000); // Check every second
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (generatedLetter) {
        // FIX: Use LogStatus enum member instead of string literal.
        const id = addLogEntry('Загружен предыдущий сеанс.', LogStatus.SUCCESS);
        // FIX: Use LogStatus enum member instead of string literal.
        setTimeout(() => addLogEntry('Загружен предыдущий сеанс.', LogStatus.SUCCESS, id), 5000);
    }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount

  const startNewAnalysis = () => {
    setVacancyText('');
    setCompanyUrl('');
    setCompanyDescription('');
    setVacancyUrlInput('');
    setKeyAccents('');
    setPartialVacancyData(null);
    setAnalysisResult(null);
    setGeneratedLetter('');
    setAiCommentary('');
    setCompanyInfo(null);
    setAssistantAdvice(null);
    setCompanyFile(null);
    setIsManualInput(false);
    setError(null);
    setShowAdvice(false);
    setAdviceError(null);
    setIsCurrentAnalysisSaved(false);
    setRefinementInput('');
    // FIX: Use LogStatus enum member instead of string literal.
    addLogEntry('Начат новый анализ. Все поля очищены.', LogStatus.SUCCESS);
  };

  const handleCompanyDescFile = async (file: File | null) => {
    setError(null);
    if (!file) {
      return;
    }

    setIsParsingCompanyDesc(true);
    // FIX: Use LogStatus enum member instead of string literal.
    const logId = addLogEntry(`Читаем файл описания компании: ${file.name}`, LogStatus.IN_PROGRESS);

    try {
      let text = '';
      if (file.type === 'application/pdf') {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await window.pdfjsLib.getDocument(arrayBuffer).promise;
        const textItems = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          textItems.push(...content.items.map((item: any) => item.str));
        }
        text = textItems.join(' ');
      } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        const arrayBuffer = await file.arrayBuffer();
        const result = await window.mammoth.extractRawText({ arrayBuffer });
        text = result.value;
      } else if (file.type === 'text/plain') {
        text = await file.text();
      } else {
          throw new Error("Unsupported file type");
      }
      setCompanyDescription(text);
      // FIX: Use LogStatus enum member instead of string literal.
      addLogEntry('Описание компании успешно загружено из файла.', LogStatus.SUCCESS, logId);
    } catch (error) {
      console.error("File parsing error:", error);
      const errorMessage = "Не удалось прочитать файл. Убедитесь, что это текстовый PDF/DOCX, а не изображение.";
      setError(errorMessage);
      // FIX: Use LogStatus enum member instead of string literal.
      addLogEntry(errorMessage, LogStatus.ERROR, logId);
    } finally {
      setIsParsingCompanyDesc(false);
    }
  };

  const handleParseUrl = async () => {
    if (!vacancyUrlInput.trim()) {
        setError('Пожалуйста, вставьте ссылку на вакансию.');
        // FIX: Use LogStatus enum member instead of string literal.
        addLogEntry('Ошибка: ссылка на вакансию не указана.', LogStatus.ERROR);
        return;
    }

    setError(null);
    setIsParsingUrl(true);
    startNewAnalysis(); 
    // FIX: Use LogStatus enum member instead of string literal.
    const logId = addLogEntry('Получаю данные по ссылке (попытка 1)...', LogStatus.IN_PROGRESS);

    try {
        const parsedData = await parseVacancyFromUrl(vacancyUrlInput);

        if (!parsedData.vacancyText || !parsedData.jobTitle) {
            // FIX: Use LogStatus enum member instead of string literal.
            addLogEntry('Полный текст недоступен, ищу метаданные (попытка 2)...', LogStatus.IN_PROGRESS, logId);
            try {
                const metadata = await parseVacancyMetadataFromUrl(vacancyUrlInput);
                if (metadata.jobTitle || metadata.companyName) {
                    setPartialVacancyData(metadata);
                    // FIX: Use LogStatus enum member instead of string literal.
                    addLogEntry('Частичные данные (должность/компания) найдены!', LogStatus.SUCCESS, logId);
                    setError(`Мы не смогли получить полный текст из-за защиты сайта. Мы нашли название должности и компании. Пожалуйста, скопируйте остальной текст вакансии (обязанности, требования) и вставьте его в поле ниже.`);
                } else {
                    throw new Error("No metadata found");
                }
            } catch (metaErr) {
                 // FIX: Use LogStatus enum member instead of string literal.
                 addLogEntry('Не удалось найти даже частичные данные.', LogStatus.ERROR, logId);
                 setError(`Не удалось получить данные по ссылке. Сайты вроде hh.ru часто используют защиту ("Проверка браузера..."), которую AI не может пройти. Пожалуйста, скопируйте текст вакансии вручную.`);
            } finally {
                setIsManualInput(true);
            }
        } else {
            setVacancyText(parsedData.vacancyText);
            if (!companyDescription.trim()) {
                setCompanyDescription(parsedData.companyDescription || '');
            }
            if (parsedData.companyUrl && !companyUrl.trim()) {
                setCompanyUrl(parsedData.companyUrl);
            }
            // FIX: Use LogStatus enum member instead of string literal.
            addLogEntry('Данные по вакансии успешно загружены!', LogStatus.SUCCESS, logId);
            setIsManualInput(true);
        }
    } catch (err) {
        console.error(err);
        const errorMessage = err instanceof Error ? err.message : 'Произошла неизвестная ошибка при парсинге.';
        setError(errorMessage);
        // FIX: Use LogStatus enum member instead of string literal.
        addLogEntry(`Ошибка парсинга: ${errorMessage}`, LogStatus.ERROR, logId);
        setIsManualInput(true);
    } finally {
        setIsParsingUrl(false);
    }
};
  
  const handleGenerate = async () => {
    if (!resumeText.trim() || !vacancyText.trim()) {
      setError('Пожалуйста, выберите основное резюме (во вкладке "Моё Резюме") и введите описание вакансии.');
      // FIX: Use LogStatus enum member instead of string literal.
      addLogEntry('Ошибка: не все обязательные поля заполнены.', LogStatus.ERROR);
      return;
    }
    
    setError(null);
    setIsLoading(true);
    setGeneratedLetter('');
    setAiCommentary('');
    setAnalysisResult(null);
    setCompanyInfo(null);
    setAssistantAdvice(null);
    setShowAdvice(false);
    setAdviceError(null);
    setIsCurrentAnalysisSaved(false);

    // FIX: Use LogStatus enum member instead of string literal.
    const logId = addLogEntry('Начинаю анализ...', LogStatus.IN_PROGRESS);

    try {
      const result = await generateAnalysisAndCoverLetter(resumeText, supplementaryResumeText, vacancyText, companyUrl, companyDescription, keyAccents, companyFile, partialVacancyData, settings);
      
      setPartialVacancyData(null); 

      setGeneratedLetter(result.coverLetter);
      setAiCommentary(result.aiCommentary);
      const newAnalysisResult: AnalysisResult = {
        jobTitle: result.jobTitle,
        companyName: result.companyName,
        matchPercentage: result.matchPercentage,
        salaryInfo: result.salaryInfo,
        testTaskInfo: result.testTaskInfo,
        workConditions: result.workConditions,
        codeWord: result.codeWord,
        matchAnalysis: result.matchAnalysis,
        jobResponsibilities: result.jobResponsibilities,
      };
      setAnalysisResult(newAnalysisResult);

      // FIX: Use LogStatus enum member instead of string literal.
      addLogEntry('Анализ и генерация успешно завершены!', LogStatus.SUCCESS, logId);
      
      const postAnalysisTasks = [];

      if (companyUrl.trim()) {
          postAnalysisTasks.push(
              (async () => {
                  // FIX: Use LogStatus enum member instead of string literal.
                  const companyLogId = addLogEntry(`Ищем информацию о "${result.companyName}"...`, LogStatus.IN_PROGRESS);
                  setIsCompanyInfoLoading(true);
                  try {
                      const companyData = await getCompanyInsights(result.companyName, companyUrl);
                      setCompanyInfo(companyData);
                      // FIX: Use LogStatus enum member instead of string literal.
                      addLogEntry('Информация о компании найдена.', LogStatus.SUCCESS, companyLogId);
                  } catch (companyError) {
                      console.error(companyError);
                      // FIX: Use LogStatus enum member instead of string literal.
                      addLogEntry('Не удалось найти информацию о компании.', LogStatus.ERROR, companyLogId);
                  } finally {
                      setIsCompanyInfoLoading(false);
                  }
              })()
          );
      }

      if (resumeText.trim()) {
          postAnalysisTasks.push(
              (async () => {
                  // FIX: Use LogStatus enum member instead of string literal.
                  const adviceLogId = addLogEntry('Ассистент готовит рекомендации...', LogStatus.IN_PROGRESS);
                  setIsAdviceLoading(true);
                  setAdviceError(null);
                  setShowAdvice(true); 
                  try {
                      const advice = await getAssistantAdvice(resumeText, supplementaryResumeText, vacancyText);
                      setAssistantAdvice(advice);
                      // FIX: Use LogStatus enum member instead of string literal.
                      addLogEntry('Рекомендации готовы.', LogStatus.SUCCESS, adviceLogId);
                  } catch (adviceErr) {
                      console.error(adviceErr);
                      const errorMessage = adviceErr instanceof Error ? adviceErr.message : 'Не удалось получить совет.';
                      setAdviceError(errorMessage); 
                      // FIX: Use LogStatus enum member instead of string literal.
                      addLogEntry(`Ошибка рекомендаций: ${errorMessage}`, LogStatus.ERROR, adviceLogId);
                  } finally {
                      setIsAdviceLoading(false);
                  }
              })()
          );
      }
      
      await Promise.all(postAnalysisTasks);

    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'Произошла неизвестная ошибка.';
      setError(errorMessage);
      // FIX: Use LogStatus enum member instead of string literal.
      addLogEntry(`Ошибка генерации: ${errorMessage}`, LogStatus.ERROR, logId);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefineLetter = async () => {
    if (!refinementInput.trim() || !generatedLetter.trim()) {
      setError("Пожалуйста, введите инструкции для улучшения текста.");
      return;
    }
    setIsRefining(true);
    setError(null);
    // FIX: Use LogStatus enum member instead of string literal.
    const logId = addLogEntry('Улучшаю текст письма...', LogStatus.IN_PROGRESS);
    try {
      const result = await refineCoverLetter(generatedLetter, refinementInput);
      setGeneratedLetter(result.refinedLetter);
      setRefinementInput('');
      // FIX: Use LogStatus enum member instead of string literal.
      addLogEntry('Текст письма успешно доработан!', LogStatus.SUCCESS, logId);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Произошла ошибка при доработке.";
      setError(errorMessage);
      // FIX: Use LogStatus enum member instead of string literal.
      addLogEntry(`Ошибка: ${errorMessage}`, LogStatus.ERROR, logId);
    } finally {
      setIsRefining(false);
    }
  };

  const handleSaveToArchive = () => {
    if (!analysisResult) return;
    const newVacancy: ArchivedVacancy = {
        id: new Date().toISOString(),
        companyName: analysisResult.companyName,
        jobTitle: analysisResult.jobTitle,
        status: ApplicationStatus.DRAFT,
        salaryInfo: analysisResult.salaryInfo,
        analysisDate: new Date().toLocaleDateString(),
        coverLetter: generatedLetter,
        aiCommentary: aiCommentary,
        analysisResult: analysisResult,
        vacancyText: vacancyText,
        companyUrl: companyUrl,
        companyDescription: companyDescription,
        assistantAdvice: assistantAdvice, // Save current advice state
    };
    onAddToArchive(newVacancy);
    setIsCurrentAnalysisSaved(true);
    // FIX: Use LogStatus enum member instead of string literal.
    addLogEntry(`Вакансия "${analysisResult.jobTitle}" успешно сохранена в архив.`, LogStatus.SUCCESS);
  }
  
  const copyToClipboard = () => {
      // Logic to strip commentary if it's still part of the letter for some reason (legacy)
      const letterOnly = generatedLetter.split("[Комментарий от AI:")[0].trim();
      navigator.clipboard.writeText(letterOnly).then(() => {
          // FIX: Use LogStatus enum member instead of string literal.
          addLogEntry('Текст письма скопирован.', LogStatus.SUCCESS);
      });
  };

  const exportToFile = (format: 'txt' | 'docx' | 'pdf') => {
    const filename = `cover_letter_${analysisResult?.jobTitle?.replace(/\s/g, '_') || 'export'}`;
    const letterOnly = generatedLetter.split("[Комментарий от AI:")[0].trim();
    
    try {
        if (format === 'txt') {
            const blob = new Blob([letterOnly], { type: 'text/plain;charset=utf-8' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `${filename}.txt`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);
        } else if (format === 'docx') {
            if (!window.docx) {
                throw new Error("Библиотека для DOCX не загружена.");
            }
            const { Packer, Document, Paragraph, TextRun } = window.docx;
            const paragraphs = letterOnly.split('\n').map(p => new Paragraph({
                children: [new TextRun(p)]
            }));
            const doc = new Document({
                sections: [{ children: paragraphs }],
            });
            Packer.toBlob(doc).then((blob: Blob) => {
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `${filename}.docx`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);
            }).catch(err => {
                console.error("Error creating DOCX blob:", err);
                throw new Error('Ошибка при создании DOCX файла.');
            });
        } else if (format === 'pdf') {
            if (!window.jspdf) {
                throw new Error("Библиотека для PDF не загружена.");
            }
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
            
            doc.setFont('PT Sans', 'normal');
            doc.setFontSize(11);

            const margin = 15;
            const usableWidth = doc.internal.pageSize.getWidth() - (margin * 2);
            let y = margin;

            const paragraphs = letterOnly.split(/\n\s*\n/); 

            paragraphs.forEach(paragraph => {
                const lines = doc.splitTextToSize(paragraph.trim(), usableWidth);
                if (y + (lines.length * 5) > 282) { // A4 height ~297mm, margin 15mm
                    doc.addPage();
                    y = margin;
                }
                doc.text(lines, margin, y);
                y += (lines.length * 5) + 5; // line height approx 5mm, paragraph spacing 5mm
            });

            doc.save(`${filename}.pdf`);
        }
        // FIX: Use LogStatus enum member instead of string literal.
        addLogEntry(`Файл экспортирован в ${format.toUpperCase()}.`, LogStatus.SUCCESS);
    } catch(e) {
        const message = e instanceof Error ? e.message : `Ошибка экспорта в ${format.toUpperCase()}`;
        // FIX: Use LogStatus enum member instead of string literal.
        addLogEntry(message, LogStatus.ERROR);
        console.error("Export error:", e);
        setError(message);
    }
  };

  const isSessionActive = !!generatedLetter;
  const mainResumes = resumeEntries.filter(r => r.type === 'main');
  const suppResumes = resumeEntries.filter(r => r.type === 'supplementary');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Input Panel */}
      <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
        {isSessionActive && (
          <div className="mb-6 text-center border-b border-gray-700 pb-6">
            <p className="text-sm text-gray-400 mb-3">Загружен предыдущий анализ. Вы можете сохранить его или начать новый.</p>
            <button
              onClick={startNewAnalysis}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-md transition-all duration-300 w-full"
            >
              Начать новый анализ
            </button>
          </div>
        )}
        <div className="flex items-center gap-2 mb-6">
            <h2 className="text-2xl font-bold text-indigo-400">1. Введите данные</h2>
            <Tooltip text="Заполните эту форму, чтобы AI мог проанализировать вакансию и составить для вас сопроводительное письмо.">
                <QuestionMarkCircleIcon className="h-5 w-5 text-gray-500 cursor-help" />
            </Tooltip>
        </div>
        <div className="space-y-6">
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-900/50 p-4 rounded-lg">
             <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-gray-300 mb-2">
                    <span>Основное резюме</span>
                </label>
                 <select
                    value={selectedMainResumeId || ''}
                    onChange={(e) => setSelectedMainResumeId(e.target.value || null)}
                    className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 transition"
                >
                    <option value="">-- Выберите резюме --</option>
                    {mainResumes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
             </div>
             <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-gray-300 mb-2">
                    <span>Доп. информация</span>
                </label>
                 <select
                    value={selectedSuppResumeId || ''}
                    onChange={(e) => setSelectedSuppResumeId(e.target.value || null)}
                    className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 transition"
                >
                    <option value="">-- Не использовать --</option>
                    {suppResumes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
             </div>
             {mainResumes.length === 0 && (
                <p className="sm:col-span-2 text-center text-sm text-yellow-400">
                    Не забудьте загрузить ваше резюме во вкладке "Моё Резюме".
                </p>
             )}
          </div>
          
          {!isManualInput ? (
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-300 mb-2">
                  <span>Ссылка на вакансию (hh.ru, habr.career, etc.)</span>
              </label>
              <div className="flex items-stretch gap-2">
                <input
                  type="url"
                  value={vacancyUrlInput}
                  onChange={(e) => setVacancyUrlInput(e.target.value)}
                  placeholder="https://hh.ru/vacancy/..."
                  className="flex-grow w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                />
                <button
                  onClick={handleParseUrl}
                  disabled={isParsingUrl || !vacancyUrlInput}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-900 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-md transition-all duration-300 flex items-center justify-center"
                >
                  {isParsingUrl ? <Spinner /> : "Получить"}
                </button>
              </div>
               {!isParsingUrl && !vacancyText.trim() && vacancyUrlInput.trim() && (
                <p className="text-sm text-yellow-400 mt-2 text-center">
                  Нажмите "Получить", чтобы загрузить описание вакансии.
                </p>
              )}
              <button onClick={() => setIsManualInput(true)} className="text-sm text-indigo-400 hover:underline mt-2">
                Ввести данные вручную
              </button>
            </div>
          ) : (
            <div>
              {partialVacancyData && (
                <div className="bg-gray-900/50 p-4 rounded-lg animate-fade-in mb-4">
                  <h3 className="text-lg font-semibold text-gray-200 mb-2">Частично извлеченные данные:</h3>
                  {partialVacancyData.jobTitle && <p className="text-sm text-gray-300"><strong>Должность:</strong> {partialVacancyData.jobTitle}</p>}
                  {partialVacancyData.companyName && <p className="text-sm text-gray-300"><strong>Компания:</strong> {partialVacancyData.companyName}</p>}
                </div>
               )}
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-300 mb-2">
                  <span>Описание вакансии (обязательно)</span>
              </label>
              <textarea
                value={vacancyText}
                onChange={(e) => setVacancyText(e.target.value)}
                placeholder="Вставьте сюда описание вакансии..."
                rows={8}
                className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
              />
               <button onClick={() => { setIsManualInput(false); setPartialVacancyData(null); }} className="text-sm text-indigo-400 hover:underline mt-2">
                Использовать ссылку
              </button>
            </div>
          )}
           
          {vacancyText && !partialVacancyData && (
            <div className="bg-gray-900/50 p-4 rounded-lg animate-fade-in">
              <h3 className="text-lg font-semibold text-gray-200 mb-2">Загруженное описание вакансии:</h3>
              <div className="max-h-32 overflow-y-auto text-sm text-gray-400 border-l-2 border-indigo-500 pl-3">
                {vacancyText}
              </div>
            </div>
          )}
          
          <div>
            <label className="flex items-center gap-1.5 text-sm font-medium text-gray-300 mb-2">
                <span>На чем сделать акцент в письме? (необязательно)</span>
                <Tooltip text="Укажите 2-3 ключевых навыка или достижения из вашего опыта, которые, по вашему мнению, наиболее важны для этой конкретной вакансии. AI сфокусируется на них.">
                    <QuestionMarkCircleIcon className="h-4 w-4 text-gray-500 cursor-help" />
                </Tooltip>
            </label>
            <textarea
              value={keyAccents}
              onChange={(e) => setKeyAccents(e.target.value)}
              placeholder="Пример: Сделай акцент на моем опыте с высоконагруженными системами и управлением командой из 5 человек."
              rows={4}
              className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
            />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-sm font-medium text-gray-300 mb-2">
                <span>Описание компании (необязательно)</span>
            </label>
            <textarea
              value={companyDescription}
              onChange={(e) => setCompanyDescription(e.target.value)}
              placeholder="Вставьте сюда описание компании или загрузите файл ниже..."
              rows={4}
              className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
            />
             <div className="mt-2">
               <FileDropzone
                 label=""
                 onFileSelect={handleCompanyDescFile}
                 acceptedFiles=".pdf,.docx,.txt"
               />
               {isParsingCompanyDesc && (
                 <div className="mt-2 flex items-center justify-center gap-2 text-gray-400">
                   <Spinner /> <span>Читаем файл...</span>
                 </div>
               )}
            </div>
          </div>
          <FileDropzone
            label="Презентация/файл о компании (необязательно)"
            onFileSelect={setCompanyFile}
            acceptedFiles=".pdf,.docx,.txt"
          />
          <div>
            <label className="flex items-center gap-1.5 text-sm font-medium text-gray-300 mb-2">
                <span>Сайт компании (необязательно)</span>
            </label>
            <input
              type="url"
              value={companyUrl}
              onChange={(e) => setCompanyUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
            />
          </div>
          {settings.customRules && (
            <div className="text-center text-sm text-purple-300 bg-purple-900/50 p-3 rounded-md">
              💡 Используются ваши персональные правила для генерации писем.
            </div>
          )}
          <button
            onClick={handleGenerate}
            disabled={isLoading || !vacancyText.trim() || !resumeText.trim()}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-900 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-all duration-300 flex items-center justify-center gap-2"
          >
            {isLoading ? <Spinner /> : 'Анализировать и сгенерировать'}
          </button>
          {error && <p className="text-red-400 text-sm mt-2 text-center">{error}</p>}
        </div>
      </div>

      {/* Output Panel */}
      <div className="bg-gray-800 p-6 rounded-lg shadow-lg min-h-[500px]">
        <div className="flex items-center gap-2 mb-6">
            <h2 className="text-2xl font-bold text-purple-400">2. Результаты</h2>
            <Tooltip text="Здесь появится сгенерированное письмо и подробный анализ вашего соответствия вакансии.">
                <QuestionMarkCircleIcon className="h-5 w-5 text-gray-500 cursor-help" />
            </Tooltip>
        </div>
        {isLoading && (
            <div className="flex flex-col items-center justify-center h-full">
                <Spinner />
                <p className="mt-4 text-gray-400">Анализирую данные и создаю контент...</p>
            </div>
        )}
        {!isLoading && !generatedLetter && (
            <div className="flex items-center justify-center h-full text-center text-gray-500">
                <p>Ваше сгенерированное сопроводительное письмо и анализ появятся здесь.</p>
            </div>
        )}
        {analysisResult && (
            <div className="space-y-6">
                <Dashboard result={analysisResult} />
                <CompanyInsights companyInfo={companyInfo} isLoading={isCompanyInfoLoading} companyName={analysisResult.companyName || '...'} />

                {analysisResult.jobResponsibilities?.length > 0 && (
                  <div className="bg-gray-900/50 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold mb-3 text-gray-200">Чем предстоит заниматься</h3>
                      <ul className="list-disc list-inside space-y-2 text-gray-300">
                          {analysisResult.jobResponsibilities.map((item: string, i: number) => <li key={i}>{item}</li>)}
                      </ul>
                  </div>
                )}
                
                <div>
                    <div className="flex justify-between items-center mb-2 flex-wrap gap-2">
                        <h3 className="text-lg font-semibold">Сгенерированное сопроводительное письмо</h3>
                        <div className="flex items-center gap-2">
                            <button onClick={copyToClipboard} title="Копировать" className="p-2 bg-gray-700 hover:bg-gray-600 rounded-md transition"><CopyIcon /></button>
                            <Tooltip text={libsLoaded.jspdf ? "Скачать PDF" : "Библиотека загружается..."}><button onClick={() => exportToFile('pdf')} disabled={!libsLoaded.jspdf} className="px-3 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:cursor-wait rounded-md transition flex items-center gap-2 text-sm">PDF</button></Tooltip>
                            <Tooltip text={libsLoaded.docx ? "Скачать DOCX" : "Библиотека загружается..."}><button onClick={() => exportToFile('docx')} disabled={!libsLoaded.docx} title="Скачать DOCX" className="px-3 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:cursor-wait rounded-md transition flex items-center gap-2 text-sm">DOCX</button></Tooltip>
                            <button onClick={() => exportToFile('txt')} title="Скачать TXT" className="px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-md transition flex items-center gap-2 text-sm">TXT</button>
                        </div>
                    </div>
                    <textarea
                        value={generatedLetter}
                        onChange={(e) => setGeneratedLetter(e.target.value)}
                        rows={15}
                        className="w-full bg-gray-900 border border-gray-700 rounded-md p-6 text-gray-200 font-serif leading-relaxed text-base focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition shadow-inner"
                    />
                </div>
                
                {aiCommentary && (
                  <div className="bg-gray-900/50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold mb-3 text-gray-200">Комментарий от AI</h3>
                    <div className="text-sm text-gray-300 whitespace-pre-wrap font-sans">{aiCommentary}</div>
                  </div>
                )}

                <div className="bg-gray-900/50 p-4 rounded-lg">
                  <h3 className="text-lg font-semibold mb-3 text-gray-200 flex items-center gap-2"><SparklesIcon />Доработать письмо</h3>
                   <textarea
                      value={refinementInput}
                      onChange={(e) => setRefinementInput(e.target.value)}
                      placeholder="Введите ваши инструкции. Например: 'Сделай тон менее формальным' или 'Добавь больше деталей про мой опыт с React'."
                      rows={3}
                      className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-purple-500 transition"
                    />
                    <button
                      onClick={handleRefineLetter}
                      disabled={isRefining || !refinementInput.trim()}
                      className="mt-3 w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-900 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-md transition flex items-center justify-center gap-2"
                    >
                      {isRefining ? <Spinner /> : "Улучшить"}
                    </button>
                </div>


                <div className="border-t border-gray-700 pt-6 space-y-4">
                     <button
                        onClick={handleSaveToArchive}
                        disabled={isCurrentAnalysisSaved}
                        className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-900/50 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-all duration-300 flex items-center justify-center gap-2"
                      >
                        <SaveIcon />
                        {isCurrentAnalysisSaved ? 'Сохранено в Архиве' : 'Сохранить в Архив'}
                    </button>
                    {(showAdvice || isAdviceLoading || adviceError || assistantAdvice) && (
                        <div>
                            <h3 className="text-lg font-semibold mb-3 text-gray-200 flex items-center gap-2">
                                <LightBulbIcon/> Рекомендации ассистента
                            </h3>
                            <AssistantAdviceBlock advice={assistantAdvice} isLoading={isAdviceLoading} error={adviceError} />
                        </div>
                    )}
                </div>
            </div>
        )}
      </div>
    </div>
  );
};
