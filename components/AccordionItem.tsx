
import React, { useState, useContext, useEffect } from 'react';
// FIX: Import LogStatus enum to use its members instead of string literals.
import { ArchivedVacancy, ApplicationStatus, AssistantAdvice, LogStatus } from '../types';
import { STATUS_OPTIONS, STATUS_COLORS } from '../constants';
import { Dashboard } from './Dashboard';
import { ChevronDownIcon, ChevronUpIcon, LightBulbIcon } from './icons/Icons';
import { getAssistantAdvice } from '../services/geminiService';
import { Spinner } from './Spinner';
import { AssistantAdviceBlock } from './AssistantAdviceBlock';
import { ProcessLogContext } from '../contexts/ProcessLogContext';
import { Tooltip } from './Tooltip';

interface AccordionItemProps {
  vacancy: ArchivedVacancy;
  onStatusChange: (id: string, newStatus: ApplicationStatus) => void;
  onUpdateVacancy: (id: string, updates: Partial<ArchivedVacancy>) => void;
  resumeText: string;
  supplementaryResumeText: string;
  statusLabelMap: Map<ApplicationStatus, string>;
}

export const AccordionItem: React.FC<AccordionItemProps> = ({ vacancy, onStatusChange, onUpdateVacancy, resumeText, supplementaryResumeText, statusLabelMap }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [assistantAdvice, setAssistantAdvice] = useState<AssistantAdvice | null>(vacancy.assistantAdvice || null);
  const [isAdviceLoading, setIsAdviceLoading] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);
  const [showAdvice, setShowAdvice] = useState(false);
  
  const { addLogEntry } = useContext(ProcessLogContext);

  useEffect(() => {
    // If vacancy data changes from parent, update local state
    setAssistantAdvice(vacancy.assistantAdvice || null);
  }, [vacancy.assistantAdvice]);


  const handleGetAdvice = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setAdviceError(null);

    if (!resumeText || !resumeText.trim()) {
        // FIX: Use LogStatus enum member instead of string literal.
        addLogEntry("Невозможно получить совет без резюме. Заполните его во вкладке 'Моё Резюме'.", LogStatus.ERROR);
        return;
    }

    if (!assistantAdvice) {
        setIsAdviceLoading(true);
        setShowAdvice(true); // Show immediately with loader
        // FIX: Use LogStatus enum member instead of string literal.
        const logId = addLogEntry(`Готовлю рекомендации для "${vacancy.jobTitle}"...`, LogStatus.IN_PROGRESS);
        try {
            // Use stored vacancy text for analysis
            const advice = await getAssistantAdvice(resumeText, supplementaryResumeText, vacancy.vacancyText);
            setAssistantAdvice(advice);
            onUpdateVacancy(vacancy.id, { assistantAdvice: advice });
            // FIX: Use LogStatus enum member instead of string literal.
            addLogEntry('Рекомендации по архивной вакансии готовы.', LogStatus.SUCCESS, logId);
        } catch (adviceError) {
             console.error(adviceError);
             const message = adviceError instanceof Error ? adviceError.message : 'Не удалось получить совет.';
             setAdviceError(message);
             // FIX: Use LogStatus enum member instead of string literal.
             addLogEntry(`Ошибка: ${message}`, LogStatus.ERROR, logId);
        } finally {
            setIsAdviceLoading(false);
        }
    } else {
        setShowAdvice(!showAdvice);
    }
  };

  const isAdviceDisabled = !resumeText.trim();

  return (
    <div className="bg-gray-900/50 rounded-lg overflow-hidden transition-all">
      <div 
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-700/50"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-4 flex-grow min-w-0">
          <Tooltip text={statusLabelMap.get(vacancy.status) || vacancy.status}>
            <div className={`w-3 h-3 rounded-full flex-shrink-0 ${STATUS_COLORS[vacancy.status]}`}></div>
          </Tooltip>
          <div className="flex-grow min-w-0">
            <p className="font-semibold text-white truncate">{vacancy.jobTitle}</p>
            <p className="text-sm text-gray-400 truncate">{vacancy.companyName} - <span className="hidden sm:inline">{statusLabelMap.get(vacancy.status) || vacancy.status}</span></p>
          </div>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0 ml-4">
          <p className="text-sm text-gray-400 hidden sm:block truncate">{vacancy.salaryInfo}</p>
          <p className="text-sm text-gray-400 hidden md:block">{vacancy.analysisDate}</p>
          {isOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}
        </div>
      </div>

      {isOpen && (
        <div className="bg-gray-800/70 p-6 border-t border-gray-700 space-y-6">
           <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <label className="text-sm text-gray-400">Изменить статус:</label>
                    <select
                        value={vacancy.status}
                        onChange={(e) => onStatusChange(vacancy.id, e.target.value as ApplicationStatus)}
                        onClick={(e) => e.stopPropagation()}
                        className="ml-2 bg-gray-700 border border-gray-600 rounded-md p-2 text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                    >
                        {STATUS_OPTIONS.map(status => (
                            <option key={status.value} value={status.value}>{status.label}</option>
                        ))}
                    </select>
                </div>
                <Tooltip text={isAdviceDisabled ? "Сначала заполните резюме во вкладке 'Моё Резюме'" : "Получить совет от ассистента"}>
                    <button
                        onClick={handleGetAdvice}
                        disabled={isAdviceLoading || isAdviceDisabled}
                        className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-900/50 disabled:cursor-not-allowed text-white font-bold py-1 px-3 rounded-md transition flex items-center justify-center gap-2 text-sm"
                      >
                        {isAdviceLoading ? <Spinner/> : <LightBulbIcon />}
                        {showAdvice ? "Скрыть совет" : assistantAdvice ? "Показать совет" : "Совет ассистента"}
                    </button>
                </Tooltip>
            </div>

            {showAdvice && <AssistantAdviceBlock advice={assistantAdvice} isLoading={isAdviceLoading} error={adviceError} />}
            
            <Dashboard result={vacancy.analysisResult} />
            
            <div>
                <h4 className="text-lg font-semibold mb-2 text-purple-400">Сопроводительное письмо</h4>
                <div className="bg-gray-900 p-4 rounded-md text-gray-300 whitespace-pre-wrap leading-relaxed text-sm max-h-96 overflow-y-auto">
                    {vacancy.coverLetter}
                </div>
            </div>
             {vacancy.aiCommentary && (
                <div>
                    <h4 className="text-lg font-semibold mb-2 text-purple-400">Комментарий от AI</h4>
                    <div className="bg-gray-900 p-4 rounded-md text-gray-300 whitespace-pre-wrap leading-relaxed text-sm">
                        {vacancy.aiCommentary}
                    </div>
                </div>
            )}
        </div>
      )}
    </div>
  );
};
