
import React from 'react';
import { CompanyInfo } from '../types';
import { Spinner } from './Spinner';
import { CheckCircleIcon, InformationCircleIcon, ExclamationTriangleIcon, ExternalLinkIcon } from './icons/Icons';

interface CompanyInsightsProps {
    companyInfo: CompanyInfo | null;
    isLoading: boolean;
    companyName: string;
}

const confidenceStyles = {
    high: { icon: <CheckCircleIcon />, color: 'text-green-400' },
    medium: { icon: <InformationCircleIcon />, color: 'text-yellow-400' },
    low: { icon: <ExclamationTriangleIcon />, color: 'text-red-400' },
};

export const CompanyInsights: React.FC<CompanyInsightsProps> = ({ companyInfo, isLoading, companyName }) => {
    if (isLoading) {
        return (
            <div className="bg-gray-900/50 p-4 rounded-lg flex items-center justify-center gap-2 text-gray-400">
                <Spinner />
                <span>Ищем информацию о компании...</span>
            </div>
        );
    }

    if (!companyInfo) {
        return null;
    }

    return (
        <div className="bg-gray-900/50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-3 text-gray-200">Анализ компании: {companyName}</h3>
            <p className="text-sm text-gray-400 mb-4">{companyInfo.summary}</p>
            <div className="space-y-3">
                {companyInfo.insights.map((insight, index) => {
                    const style = confidenceStyles[insight.confidence];
                    return (
                        <div key={index} className="flex items-start gap-3 text-sm">
                            <div className={`mt-0.5 flex-shrink-0 ${style.color}`}>{style.icon}</div>
                            <div className="flex-grow">
                                <p className="text-gray-300">{insight.fact}</p>
                                <a 
                                    href={insight.source} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="text-xs text-indigo-400 hover:underline inline-flex items-center gap-1"
                                >
                                    Источник <ExternalLinkIcon />
                                </a>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
