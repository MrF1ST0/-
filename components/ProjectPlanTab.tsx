
import React from 'react';
import { CheckCircleIcon, SparklesIcon } from './icons/Icons';

const Feature: React.FC<{ icon: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => (
  <li className="flex items-start gap-3">
    <div className="mt-1 text-green-400 flex-shrink-0">{icon}</div>
    <span className="text-gray-300">{children}</span>
  </li>
);

const RoadmapItem: React.FC<{ icon: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => (
  <li className="flex items-start gap-3">
    <div className="mt-1 text-purple-400 flex-shrink-0">{icon}</div>
    <span className="text-gray-300">{children}</span>
  </li>
);


export const ProjectPlanTab: React.FC = () => {
  return (
    <div className="bg-gray-800 p-6 md:p-8 rounded-lg shadow-lg max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-8 text-center text-indigo-400">План проекта</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
        {/* Current Features */}
        <div>
          <h3 className="text-xl font-semibold mb-4 text-gray-100">Текущие возможности</h3>
          <ul className="space-y-3">
            <Feature icon={<CheckCircleIcon />}>
              Генерация персонализированных сопроводительных писем на базе AI.
            </Feature>
            <Feature icon={<CheckCircleIcon />}>
              Автоматический анализ вакансий: извлечение зарплаты, условий, тестовых заданий.
            </Feature>
            <Feature icon={<CheckCircleIcon />}>
              Расчет процента соответствия резюме требованиям и детальный разбор.
            </Feature>
            <Feature icon={<CheckCircleIcon />}>
              Хранение и управление историей откликов с удобной фильтрацией и поиском.
            </Feature>
            <Feature icon={<CheckCircleIcon />}>
              Гибкая настройка тона и стиля AI.
            </Feature>
            <Feature icon={<CheckCircleIcon />}>
              Экспорт готовых писем в форматы PDF, DOCX и TXT.
            </Feature>
          </ul>
        </div>

        {/* Roadmap */}
        <div>
          <h3 className="text-xl font-semibold mb-4 text-gray-100">План развития (Roadmap)</h3>
          <ul className="space-y-3">
            <RoadmapItem icon={<SparklesIcon />}>
              <strong>Динамическая адаптация резюме:</strong> Ключевое улучшение. AI не просто будет использовать ваш текст резюме, но и анализировать его на предмет нехватки информации. Он сможет предлагать, какие навыки или достижения стоит добавить или перефразировать, чтобы максимально точно соответствовать конкретной вакансии.
            </RoadmapItem>
            <RoadmapItem icon={<SparklesIcon />}>
              <strong>Интеграция с работными сайтами:</strong> Возможность вставить ссылку на вакансию (например, с hh.ru), чтобы приложение автоматически парсило всю информацию.
            </RoadmapItem>
            <RoadmapItem icon={<SparklesIcon />}>
              <strong>A/B тестирование писем:</strong> Генерация 2-3 вариантов сопроводительного письма с разными акцентами (например, на опыт, на мотивацию) для выбора лучшего.
            </RoadmapItem>
             <RoadmapItem icon={<SparklesIcon />}>
              <strong>Анализ ответа от рекрутера:</strong> Загрузка ответа от компании для анализа и получения рекомендаций по следующим шагам (например, как подготовиться к собеседованию на основе их письма).
            </RoadmapItem>
          </ul>
        </div>
      </div>
    </div>
  );
};
