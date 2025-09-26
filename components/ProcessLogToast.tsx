
import React, { useContext, useState } from 'react';
import { ProcessLogContext } from '../contexts/ProcessLogContext';
import { LogStatus } from '../types';
import { Spinner } from './Spinner';
import { CheckCircleIcon, XCircleIcon, InformationCircleIcon, ClipboardListIcon } from './icons/Icons';

const statusMap = {
  [LogStatus.IN_PROGRESS]: { icon: <Spinner />, color: 'text-blue-400' },
  [LogStatus.SUCCESS]: { icon: <CheckCircleIcon />, color: 'text-green-400' },
  [LogStatus.ERROR]: { icon: <XCircleIcon />, color: 'text-red-400' },
};

export const ProcessLogToast: React.FC = () => {
  const { logs } = useContext(ProcessLogContext);
  const [isOpen, setIsOpen] = useState(false);

  const latestLog = logs[0];
  const isInProgress = latestLog?.status === LogStatus.IN_PROGRESS;

  if (logs.length === 0) {
    return null;
  }
  
  return (
    <div
      className="fixed bottom-4 right-4 z-50"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <div className={`relative flex items-center p-3 rounded-full shadow-lg transition-all duration-300 cursor-pointer
        ${isInProgress ? 'bg-indigo-600 animate-pulse' : 'bg-gray-700 hover:bg-gray-600'}`}>
        <ClipboardListIcon />
      </div>

      {isOpen && (
        <div className="absolute bottom-full right-0 mb-2 w-72 bg-gray-800/90 backdrop-blur-sm border border-gray-700 rounded-lg shadow-xl p-3">
          <ul className="space-y-2 max-h-64 overflow-y-auto">
            {logs.map(log => {
              const { icon, color } = statusMap[log.status] || { icon: <InformationCircleIcon/>, color: 'text-gray-400' };
              return (
                <li key={log.id} className="flex items-start gap-2 text-sm">
                  <div className={`mt-0.5 flex-shrink-0 ${color}`}>{icon}</div>
                  <span className="text-gray-300">{log.message}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};
