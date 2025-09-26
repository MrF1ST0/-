
import React, { createContext, useState, useCallback, ReactNode } from 'react';
import { LogEntry, LogStatus } from '../types';

interface ProcessLogContextType {
  logs: LogEntry[];
  addLogEntry: (message: string, status: LogStatus, id?: number) => number;
}

export const ProcessLogContext = createContext<ProcessLogContextType>({
  logs: [],
  addLogEntry: () => Date.now(),
});

export const ProcessLogProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const addLogEntry = useCallback((message: string, status: LogStatus, idToUpdate?: number): number => {
    const newId = Date.now();
    if (idToUpdate) {
        setLogs(prevLogs => prevLogs.map(log => log.id === idToUpdate ? { ...log, message, status } : log));
        return idToUpdate;
    } else {
        const newLog: LogEntry = { id: newId, message, status };
        setLogs(prevLogs => [newLog, ...prevLogs].slice(0, 10)); // Keep last 10 logs
        return newId;
    }
  }, []);

  return (
    <ProcessLogContext.Provider value={{ logs, addLogEntry }}>
      {children}
    </ProcessLogContext.Provider>
  );
};
