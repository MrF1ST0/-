
import React, { useState, useMemo } from 'react';
import { type ArchivedVacancy, ApplicationStatus, AppSettings } from '../types';
import { STATUS_OPTIONS } from '../constants';
import { AccordionItem } from './AccordionItem';
import { Tooltip } from './Tooltip';
import { QuestionMarkCircleIcon } from './icons/Icons';

interface ArchiveTabProps {
  vacancies: ArchivedVacancy[];
  setVacancies: React.Dispatch<React.SetStateAction<ArchivedVacancy[]>>;
  resumeText: string;
  supplementaryResumeText: string;
  settings: AppSettings; // Pass settings for future use
  onUpdateVacancy: (id: string, updates: Partial<ArchivedVacancy>) => void;
}

const extractNumbers = (str: string) => {
    const numbers = str.match(/\d+/g)?.map(Number) || [];
    return numbers;
};

export const ArchiveTab: React.FC<ArchiveTabProps> = ({ vacancies, setVacancies, resumeText, supplementaryResumeText, settings, onUpdateVacancy }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all');
  const [salaryFrom, setSalaryFrom] = useState('');
  const [salaryTo, setSalaryTo] = useState('');
  const [workScheduleFilter, setWorkScheduleFilter] = useState('all'); // all, remote, office, hybrid
  const [testTaskFilter, setTestTaskFilter] = useState('all'); // all, yes, no

  const handleStatusChange = (id: string, newStatus: ApplicationStatus) => {
    onUpdateVacancy(id, { status: newStatus });
  };

  const filteredVacancies = useMemo(() => {
    return vacancies.filter(vacancy => {
      // Search term filter
      const matchesSearch = vacancy.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            vacancy.jobTitle.toLowerCase().includes(searchTerm.toLowerCase());
      
      // Status filter
      const matchesStatus = statusFilter === 'all' || vacancy.status === statusFilter;

      // Salary filter
      const salaryNumbers = extractNumbers(vacancy.salaryInfo);
      const salaryMin = salaryNumbers[0] || 0;
      const salaryMax = salaryNumbers[1] || salaryMin;
      const from = salaryFrom ? parseInt(salaryFrom, 10) : 0;
      const to = salaryTo ? parseInt(salaryTo, 10) : Infinity;
      const matchesSalary = salaryMin >= from && salaryMax <= to;
      
      // Work schedule filter
      const conditions = vacancy.analysisResult.workConditions.toLowerCase();
      let matchesSchedule = true;
      if (workScheduleFilter === 'remote' && !/удален|remote/i.test(conditions)) matchesSchedule = false;
      if (workScheduleFilter === 'office' && !/офис|office/i.test(conditions)) matchesSchedule = false;
      if (workScheduleFilter === 'hybrid' && !/гибрид|hybrid/i.test(conditions)) matchesSchedule = false;

      // Test task filter
      const testInfo = vacancy.analysisResult.testTaskInfo.toLowerCase();
      let matchesTestTask = true;
      if (testTaskFilter === 'yes' && /не найдено|not found/i.test(testInfo)) matchesTestTask = false;
      if (testTaskFilter === 'no' && !/не найдено|not found/i.test(testInfo)) matchesTestTask = false;

      return matchesSearch && matchesStatus && matchesSalary && matchesSchedule && matchesTestTask;
    });
  }, [vacancies, searchTerm, statusFilter, salaryFrom, salaryTo, workScheduleFilter, testTaskFilter]);

  const statusLabelMap = useMemo(() => {
    const map = new Map<ApplicationStatus, string>();
    STATUS_OPTIONS.forEach(option => map.set(option.value, option.label));
    return map;
  }, []);

  return (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
      <div className="flex items-center gap-2 mb-4">
        <h2 className="text-2xl font-bold text-indigo-400">Архив вакансий</h2>
        <Tooltip text="Здесь хранятся все ваши предыдущие отклики. Используйте фильтры для быстрого поиска.">
            <QuestionMarkCircleIcon className="h-5 w-5 text-gray-500 cursor-help" />
        </Tooltip>
      </div>
      
      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 p-4 bg-gray-900/50 rounded-lg">
        <input
          type="text"
          placeholder="Поиск по компании или должности..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | 'all')}
          className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
        >
          <option value="all">Все статусы</option>
          {STATUS_OPTIONS.map(status => (
            <option key={status.value} value={status.value}>{status.label}</option>
          ))}
        </select>
        <div className="flex items-center gap-2">
            <input type="number" placeholder="ЗП от" value={salaryFrom} onChange={e => setSalaryFrom(e.target.value)} className="w-1/2 bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500" />
            <input type="number" placeholder="ЗП до" value={salaryTo} onChange={e => setSalaryTo(e.target.value)} className="w-1/2 bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500" />
        </div>
        <select
          value={workScheduleFilter}
          onChange={(e) => setWorkScheduleFilter(e.target.value)}
          className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 transition"
        >
            <option value="all">Любой график</option>
            <option value="remote">Удаленка</option>
            <option value="office">Офис</option>
            <option value="hybrid">Гибрид</option>
        </select>
        <select
          value={testTaskFilter}
          onChange={(e) => setTestTaskFilter(e.target.value)}
          className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 transition lg:col-start-4"
        >
            <option value="all">Тестовое (любое)</option>
            <option value="yes">Есть тестовое</option>
            <option value="no">Нет тестового</option>
        </select>
      </div>

      <div className="space-y-4">
        {filteredVacancies.length > 0 ? (
          filteredVacancies.map(vacancy => (
            <AccordionItem 
              key={vacancy.id}
              vacancy={vacancy}
              onStatusChange={handleStatusChange}
              onUpdateVacancy={onUpdateVacancy}
              resumeText={resumeText}
              supplementaryResumeText={supplementaryResumeText}
              statusLabelMap={statusLabelMap}
            />
          ))
        ) : (
          <div className="text-center py-10 text-gray-500">
            <p>Архивных вакансий не найдено.</p>
            <p className="text-sm">Попробуйте сгенерировать новое сопроводительное письмо или измените фильтры.</p>
          </div>
        )}
      </div>
    </div>
  );
};
