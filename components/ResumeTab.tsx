
import React, { useState, useContext } from 'react';
import { Tooltip } from './Tooltip';
import { QuestionMarkCircleIcon, XCircleIcon, DocumentIcon } from './icons/Icons';
import { FileDropzone } from './FileDropzone';
import { Spinner } from './Spinner';
import { ProcessLogContext } from '../contexts/ProcessLogContext';
// FIX: Import LogStatus enum to use its members instead of string literals.
import { type ResumeEntry, LogStatus } from '../types';

interface ResumeTabProps {
  resumeEntries: ResumeEntry[];
  setResumeEntries: (entries: ResumeEntry[]) => void;
}

const ResumeUploader: React.FC<{ type: 'main' | 'supplementary', onAddEntry: (entry: ResumeEntry) => void }> = ({ type, onAddEntry }) => {
    const [isParsing, setIsParsing] = useState(false);
    const [parseError, setParseError] = useState<string | null>(null);
    const [fileName, setFileName] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const { addLogEntry } = useContext(ProcessLogContext);

    const handleFileSelect = (selectedFile: File | null) => {
        setParseError(null);
        setFile(selectedFile);
        if (selectedFile && !fileName) {
            setFileName(selectedFile.name.replace(/\.[^/.]+$/, "")); // Set default name without extension
        }
    };

    const handleAdd = async () => {
        if (!file || !fileName.trim()) {
            setParseError('Пожалуйста, выберите файл и дайте ему имя.');
            return;
        }

        setIsParsing(true);
        setParseError(null);
        // FIX: Use LogStatus enum member instead of string literal.
        const logId = addLogEntry(`Читаем файл: ${file.name}`, LogStatus.IN_PROGRESS);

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
            
            const newEntry: ResumeEntry = {
                id: `${type}-${Date.now()}`,
                name: fileName.trim(),
                text: text,
                type: type,
            };
            
            onAddEntry(newEntry);
            // FIX: Use LogStatus enum member instead of string literal.
            addLogEntry(`"${fileName.trim()}" успешно загружено.`, LogStatus.SUCCESS, logId);

            // Reset form
            setFile(null);
            setFileName('');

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

    return (
        <div className="bg-gray-900/50 p-4 rounded-lg space-y-4">
            <h3 className="font-semibold text-lg text-gray-200">Добавить новое</h3>
            <FileDropzone
                label=""
                onFileSelect={handleFileSelect}
                acceptedFiles=".pdf,.docx,.txt"
            />
             {file && (
                 <div>
                     <label className="text-sm font-medium text-gray-300 mb-2 block">Имя для этого документа</label>
                     <input
                        type="text"
                        value={fileName}
                        onChange={(e) => setFileName(e.target.value)}
                        placeholder="Например, Резюме для Frontend"
                        className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500"
                     />
                 </div>
             )}
             <button
                onClick={handleAdd}
                disabled={isParsing || !file || !fileName.trim()}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-900 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-md transition flex items-center justify-center"
             >
                {isParsing ? <Spinner /> : 'Добавить'}
             </button>
            {parseError && <p className="mt-2 text-center text-red-400">{parseError}</p>}
        </div>
    );
};

const ResumeList: React.FC<{ entries: ResumeEntry[], onDelete: (id: string) => void }> = ({ entries, onDelete }) => {
    return (
        <div className="space-y-3">
            {entries.length > 0 ? entries.map(entry => (
                <div key={entry.id} className="bg-gray-700/50 p-3 rounded-md flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <DocumentIcon className="h-6 w-6 text-indigo-400 flex-shrink-0" />
                        <p className="font-medium text-gray-200 truncate" title={entry.name}>{entry.name}</p>
                    </div>
                    <button onClick={() => onDelete(entry.id)} className="text-gray-500 hover:text-red-400 transition-colors flex-shrink-0">
                        <XCircleIcon />
                    </button>
                </div>
            )) : (
                <p className="text-center text-gray-500 py-4">Здесь пока ничего нет.</p>
            )}
        </div>
    );
};

export const ResumeTab: React.FC<ResumeTabProps> = ({ resumeEntries, setResumeEntries }) => {
    
    const handleAddEntry = (newEntry: ResumeEntry) => {
        setResumeEntries([...resumeEntries, newEntry]);
    };

    const handleDeleteEntry = (id: string) => {
        setResumeEntries(resumeEntries.filter(entry => entry.id !== id));
    };

    const mainResumes = resumeEntries.filter(e => e.type === 'main');
    const supplementaryDocs = resumeEntries.filter(e => e.type === 'supplementary');

    return (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg max-w-4xl mx-auto space-y-8">
      {/* Main Resume Section */}
      <div>
        <div className="flex items-center gap-2 mb-2">
            <h2 className="text-2xl font-bold text-indigo-400">Мои Основные Резюме</h2>
            <Tooltip text="Загрузите сюда разные версии вашего основного резюме. Вы сможете выбрать нужное при анализе вакансии.">
                <QuestionMarkCircleIcon className="h-5 w-5 text-gray-500 cursor-help" />
            </Tooltip>
        </div>
        <p className="text-gray-400 mb-4">
            Здесь хранятся ваши основные резюме.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ResumeUploader type="main" onAddEntry={handleAddEntry} />
            <div className="space-y-4">
                <h3 className="font-semibold text-lg text-gray-200">Загруженные резюме</h3>
                <ResumeList entries={mainResumes} onDelete={handleDeleteEntry} />
            </div>
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-gray-700"></div>

      {/* Supplementary Info Section */}
      <div>
        <div className="flex items-center gap-2 mb-2">
            <h2 className="text-2xl font-bold text-indigo-400">Моя Дополнительная Информация</h2>
            <Tooltip text="Загрузите сюда файлы с подробным описанием проектов, портфолио или любым другим контекстом. AI будет использовать их ВМЕСТЕ с основным резюме для глубокого анализа.">
                <QuestionMarkCircleIcon className="h-5 w-5 text-gray-500 cursor-help" />
            </Tooltip>
        </div>
        <p className="text-gray-400 mb-4">
            Здесь можно хранить детали проектов, сопроводительные эссе и другие вспомогательные документы.
        </p>
         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ResumeUploader type="supplementary" onAddEntry={handleAddEntry} />
            <div className="space-y-4">
                <h3 className="font-semibold text-lg text-gray-200">Загруженные документы</h3>
                <ResumeList entries={supplementaryDocs} onDelete={handleDeleteEntry} />
            </div>
        </div>
      </div>
    </div>
  );
};
