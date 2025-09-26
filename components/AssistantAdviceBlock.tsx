import React from 'react';
import { AssistantAdvice } from '../types';
import { Spinner } from './Spinner';
import { InformationCircleIcon, ExclamationTriangleIcon, LightBulbIcon } from './icons/Icons';

interface AssistantAdviceProps {
    advice: AssistantAdvice | null;
    isLoading: boolean;
    error?: string | null;
}

const AdviceSection: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode; }> = ({ title, icon, children }) => (
    <div>
        <h4 className="flex items-center gap-2 font-semibold text-gray-200 mb-2">
            {icon}
            {title}
        </h4>
        {children}
    </div>
);

export const AssistantAdviceBlock: React.FC<AssistantAdviceProps> = ({ advice, isLoading, error }) => {
    if (isLoading) {
        return (
            <div className="mt-4 flex items-center justify-center gap-2 text-gray-400">
                <Spinner />
                <span>Ассистент думает...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-900/50 p-4 mt-4 rounded-lg space-y-2 animate-fade-in text-red-300">
                <h4 className="flex items-center gap-2 font-semibold">
                    <ExclamationTriangleIcon />
                    Ошибка при получении рекомендаций
                </h4>
                <p className="text-sm">{error}</p>
            </div>
        )
    }
    
    if (!advice) {
        return null; // Don't render anything if there's no advice and no error/loader
    }

    return (
        <div className="bg-gray-900/50 p-4 mt-4 rounded-lg space-y-4 animate-fade-in">
            <AdviceSection title="Насколько вам это подходит?" icon={<LightBulbIcon className="h-5 w-5 text-yellow-300" />}>
                <p className="text-sm text-gray-300">{advice.fitAnalysis}</p>
            </AdviceSection>
            
            <AdviceSection title="Что стоит уточнить" icon={<InformationCircleIcon />}>
                <ul className="list-disc list-inside space-y-1 text-sm text-gray-300">
                    {advice.pointsToClarify.map((point, i) => <li key={i}>{point}</li>)}
                </ul>
            </AdviceSection>

            <AdviceSection title="Возможные 'красные флаги'" icon={<ExclamationTriangleIcon />}>
                 <ul className="list-disc list-inside space-y-1 text-sm text-gray-300">
                    {advice.potentialRedFlags.map((flag, i) => <li key={i}>{flag}</li>)}
                </ul>
            </AdviceSection>
            
        </div>
    );
};