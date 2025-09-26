import React, { useState, useContext } from 'react';
// FIX: Import LogStatus enum to use its members instead of string literals.
import { type AppSettings, LogStatus } from '../types';
import { ExternalLinkIcon, QuestionMarkCircleIcon, CheckCircleIcon } from './icons/Icons';
import { Tooltip } from './Tooltip';
import { FileDropzone } from './FileDropzone';
import { Spinner } from './Spinner';
import { ProcessLogContext } from '../contexts/ProcessLogContext';

interface SettingsTabProps {
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({ settings, setSettings }) => {
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const { addLogEntry } = useContext(ProcessLogContext);

  const handleSettingChange = <K extends keyof AppSettings,>(key: K, value: AppSettings[K]) => {
    setSettings(prev => ({...prev, [key]: value}));
  };

  const handleRulesFileSelect = async (file: File | null) => {
    setParseError(null);
    if (!file) {
      handleSettingChange('customRules', '');
      return;
    }

    setIsParsing(true);
    handleSettingChange('customRules', '');
    // FIX: Use LogStatus enum member instead of string literal.
    const logId = addLogEntry(`Читаем файл с правилами: ${file.name}`, LogStatus.IN_PROGRESS);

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
      handleSettingChange('customRules', text);
      // FIX: Use LogStatus enum member instead of string literal.
      addLogEntry('Ваши правила генерации успешно загружены.', LogStatus.SUCCESS, logId);
    } catch (error) {
      console.error("File parsing error:", error);
      const errorMessage = "Не удалось прочитать файл. Убедитесь, что это текстовый PDF/DOCX, а не изображение.";
      setParseError(errorMessage);
      // FIX: Use LogStatus enum member instead of string literal.
      addLogEntry(errorMessage, LogStatus.ERROR, logId);
    } finally {
      setIsParsing(false);
    }
  };
  
  const baseInstructionsDocUrl = "https://docs.google.com/document/d/11DUsQEfSonAZcyU8XSDVgKDkORD7e24qlebT99ipsnk/edit?usp=sharing";

  return (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg max-w-4xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <h2 className="text-2xl font-bold text-indigo-400">Параметры форматирования и стиля</h2>
        <Tooltip text="Эти настройки влияют на стиль и содержание всех генерируемых писем. Они сохраняются между сессиями.">
            <QuestionMarkCircleIcon className="h-5 w-5 text-gray-500 cursor-help" />
        </Tooltip>
      </div>
      <p className="text-gray-400 mb-8">Настройте поведение AI в соответствии с вашим личным стилем. Эти настройки сохраняются автоматически.</p>
      
      <div className="space-y-6">
        <div>
           <label className="flex items-center gap-1.5 text-sm font-medium text-gray-300 mb-2">
                <span>Мои правила для сопроводительных писем</span>
                <Tooltip text="Загрузите документ (.pdf, .docx, .txt) с вашими правилами. Этот документ будет иметь наивысший приоритет при генерации.">
                    <QuestionMarkCircleIcon className="h-4 w-4 text-gray-500 cursor-help" />
                </Tooltip>
            </label>
            <FileDropzone
                label=""
                onFileSelect={handleRulesFileSelect}
                acceptedFiles=".pdf,.docx,.txt"
            />
            {isParsing && (
                <div className="mt-2 flex items-center justify-center gap-2 text-gray-400">
                    <Spinner /> <span>Читаем файл...</span>
                </div>
            )}
            {parseError && <p className="mt-2 text-center text-red-400">{parseError}</p>}
            {settings.customRules && !isParsing && (
                <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-2 text-sm text-green-400 bg-green-900/50 p-3 rounded-md">
                        <CheckCircleIcon />
                        <span>Правила активны и используются для генерации.</span>
                    </div>
                    <div className="w-full bg-gray-900 border border-gray-700 rounded-md p-4 text-gray-300 text-xs max-h-48 overflow-y-auto">
                        <pre className="whitespace-pre-wrap font-sans">{settings.customRules}</pre>
                    </div>
                </div>
            )}
        </div>
        
        <div>
          <label className="flex items-center gap-1.5 text-sm font-medium text-gray-300 mb-2">
            <span>Стиль и тон</span>
            <Tooltip text="Выберите тон, который AI будет использовать при написании письма. 'Формальный' — для консервативных компаний, 'Энергичный' — для стартапов.">
                <QuestionMarkCircleIcon className="h-4 w-4 text-gray-500 cursor-help" />
            </Tooltip>
          </label>
          <select
            value={settings.tone}
            onChange={(e) => handleSettingChange('tone', e.target.value as AppSettings['tone'])}
            className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
          >
            <option>Формальный</option>
            <option>Энергичный</option>
            <option>Дружелюбный</option>
          </select>
        </div>

        <div>
           <label className="flex items-center gap-1.5 text-sm font-medium text-gray-300 mb-2">
                <span>Примеры для подражания</span>
                <Tooltip text="Если у вас есть примеры удачных сопроводительных писем, вставьте их сюда. AI постарается перенять их стиль.">
                    <QuestionMarkCircleIcon className="h-4 w-4 text-gray-500 cursor-help" />
                </Tooltip>
            </label>
          <textarea
            value={settings.examples}
            onChange={(e) => handleSettingChange('examples', e.target.value)}
            placeholder="Вставьте сюда примеры сопроводительных писем, которые вам нравятся..."
            rows={8}
            className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
          />
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-sm font-medium text-gray-300 mb-2">
                <span>Дополнительные инструкции для AI</span>
                <Tooltip text="Здесь вы можете дать AI прямые указания, например: 'Никогда не упоминай мой опыт в X', или 'Всегда делай акцент на моих навыках управления'.">
                    <QuestionMarkCircleIcon className="h-4 w-4 text-gray-500 cursor-help" />
                </Tooltip>
            </label>
          <textarea
            value={settings.instructions}
            onChange={(e) => handleSettingChange('instructions', e.target.value)}
            placeholder="Дайте прямые инструкции для AI. Эта информация будет рассматриваться как высокоприоритетная."
            rows={10}
            className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
          />
        </div>

         <div className="bg-gray-900/50 p-4 rounded-lg">
          <h3 className="font-semibold text-gray-200 mb-2">Базовые правила AI (по умолчанию)</h3>
          <p className="text-sm text-gray-400 mb-3">
            Если вы не загрузите свои правила, генерация будет опираться на основной документ с правилами. Вы можете ознакомиться с ним по ссылке.
          </p>
          <a
            href={baseInstructionsDocUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-indigo-400 hover:text-indigo-300 transition-colors text-sm font-medium"
          >
            Открыть документ с правилами <ExternalLinkIcon />
          </a>
        </div>
      </div>
    </div>
  );
};
