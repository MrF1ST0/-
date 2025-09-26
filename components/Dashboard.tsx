
import React, { useState } from 'react';
import { AnalysisResult, MatchDetail } from '../types';
import { 
    CurrencyDollarIcon, DocumentTextIcon, GlobeAltIcon, SparklesIcon, 
    CheckCircleIcon, XCircleIcon, ChevronDownIcon, ChevronUpIcon, 
    QuestionMarkCircleIcon, InformationCircleIcon 
} from './icons/Icons';
import { Tooltip } from './Tooltip';

interface DashboardProps {
  result: AnalysisResult | null;
}

const DashboardWidget: React.FC<{ icon: React.ReactNode, title: string, value?: string | number | null, className?: string }> = ({ icon, title, value, className = '' }) => (
    <div className={`bg-gray-700/50 p-4 rounded-lg flex items-start gap-4 ${className}`}>
        <div className="text-purple-400 mt-1 flex-shrink-0">{icon}</div>
        <div>
            <p className="text-sm text-gray-400">{title}</p>
            <p className="text-lg font-semibold text-gray-100 break-words">{value || 'Не указано'}</p>
        </div>
    </div>
);

const WorkConditionsWidget: React.FC<{ conditions: string, className?: string }> = ({ conditions, className='' }) => {
    const conditionItems = conditions.split('\n').filter(item => item.trim() !== '');
    return (
        <div className={`bg-gray-700/50 p-4 rounded-lg flex items-start gap-4 ${className}`}>
            <div className="text-purple-400 mt-1 flex-shrink-0"><GlobeAltIcon /></div>
            <div>
                <p className="text-sm text-gray-400">Условия работы</p>
                <ul className="text-gray-100 mt-1 space-y-1">
                    {conditionItems.map((item, index) => (
                        <li key={index} className="text-sm">{item.replace(/^- /, '')}</li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

const MatchAnalysisSection: React.FC<{ title: string, tooltip: string, details: MatchDetail[], icon: React.ReactNode, colorClass: string }> = ({ title, tooltip, details, icon, colorClass }) => {
    if (!details || details.length === 0) return null;
    return (
        <div>
            <div className="flex items-center gap-2 mb-3">
                <h4 className={`font-semibold ${colorClass} flex items-center gap-2`}>
                    {icon}
                    {title}
                </h4>
                <Tooltip text={tooltip}>
                    <QuestionMarkCircleIcon className="h-4 w-4 text-gray-500 cursor-help" />
                </Tooltip>
            </div>
            <div className="space-y-4">
                {details.map((item, i) => (
                    <div key={i} className="border-l-2 border-gray-600 pl-3 text-sm">
                        <p className="font-semibold text-gray-300">"{item.requirement}"</p>
                        <p className="text-gray-400 italic mt-1">
                          <span className="font-bold not-italic text-gray-500">Резюме:</span> {item.evidence}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
};

export const Dashboard: React.FC<DashboardProps> = ({ result }) => {
  const [isAnalysisOpen, setIsAnalysisOpen] = useState(true);
  if (!result) return null;

  return (
    <div className="space-y-4 mb-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Compliance Chart (Left Column) */}
            <button
                onClick={() => setIsAnalysisOpen(!isAnalysisOpen)}
                className="bg-gray-700/50 p-4 rounded-lg flex flex-col sm:flex-row items-center justify-start gap-4 lg:col-span-1 hover:bg-gray-700 transition-colors text-left h-full"
                aria-expanded={isAnalysisOpen}
            >
                <div className="relative flex-shrink-0 w-24 h-24">
                    <svg className="w-full h-full transform -rotate-90">
                        <circle cx="50%" cy="50%" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-gray-600" />
                        <circle
                            cx="50%" cy="50%" r="40" stroke="currentColor" strokeWidth="8" fill="transparent"
                            strokeDasharray={2 * Math.PI * 40}
                            strokeDashoffset={(2 * Math.PI * 40) * (1 - result.matchPercentage / 100)}
                            className="text-indigo-500"
                            style={{ transition: 'stroke-dashoffset 0.5s ease-in-out' }}
                        />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-2xl font-bold">{result.matchPercentage}%</span>
                    </div>
                </div>
                 <div className="flex-grow text-center sm:text-left">
                    <p className="text-lg font-semibold">Соответствие</p>
                    <p className="text-sm text-gray-400">Нажмите для деталей</p>
                </div>
                <div className="self-center ml-auto">{isAnalysisOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}</div>
            </button>
            
            {/* Other Widgets (Right Column) */}
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <DashboardWidget icon={<CurrencyDollarIcon />} title="Заработная плата" value={result.salaryInfo} />
                <DashboardWidget icon={<DocumentTextIcon />} title="Тестовое задание" value={result.testTaskInfo} />
                <WorkConditionsWidget conditions={result.workConditions} className="sm:col-span-2"/>
                {result.codeWord && <DashboardWidget icon={<SparklesIcon />} title="Кодовое слово" value={result.codeWord} className="sm:col-span-2" />}
            </div>
        </div>

        {isAnalysisOpen && result.matchAnalysis && (
            <div className="bg-gray-700/50 p-6 rounded-lg grid grid-cols-1 md:grid-cols-3 gap-8 animate-fade-in">
                <MatchAnalysisSection 
                    title="Найдено в резюме"
                    tooltip="Требования из вакансии, которые однозначно и прямо подтверждаются вашим резюме."
                    details={result.matchAnalysis.positive}
                    icon={<CheckCircleIcon />}
                    colorClass="text-green-400"
                />
                <MatchAnalysisSection 
                    title="Спорно"
                    tooltip="Требования, которые подтверждаются косвенно. Например, опыт менторства при требовании управления командой."
                    details={result.matchAnalysis.disputable}
                    icon={<InformationCircleIcon />}
                    colorClass="text-yellow-400"
                />
                <MatchAnalysisSection 
                    title="Не найдено или требует внимания"
                    tooltip="Требования, которые отсутствуют в вашем резюме или требуют дополнительного обсуждения."
                    details={result.matchAnalysis.negative}
                    icon={<XCircleIcon />}
                    colorClass="text-red-400"
                />
            </div>
        )}
    </div>
  );
};