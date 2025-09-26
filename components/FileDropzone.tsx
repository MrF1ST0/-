
import React, { useState, useCallback } from 'react';
import { UploadIcon, DocumentIcon, XCircleIcon } from './icons/Icons';

interface FileDropzoneProps {
  label: string;
  onFileSelect: (file: File | null) => void;
  acceptedFiles: string;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({ label, onFileSelect, acceptedFiles }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (files: FileList | null) => {
    if (files && files.length > 0) {
      const file = files[0];
      setSelectedFile(file);
      onFileSelect(file);
    }
  };

  const clearFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedFile(null);
    onFileSelect(null);
    // Also clear the input field
    const input = e.currentTarget.closest('.relative')?.querySelector('input[type="file"]');
    if (input) {
      (input as HTMLInputElement).value = "";
    }
  };
  
  const onDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);
  
  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);
  
  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFileChange(e.dataTransfer.files);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">{label}</label>
      <div
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDragOver={onDragOver}
        onDrop={onDrop}
        className={`relative flex justify-center items-center w-full h-32 px-6 py-4 border-2 border-dashed rounded-md transition-colors ${isDragging ? 'border-indigo-500 bg-gray-700' : 'border-gray-600 hover:border-gray-500'}`}
      >
        <input
          type="file"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={(e) => handleFileChange(e.target.files)}
          accept={acceptedFiles}
          key={selectedFile ? selectedFile.name : 'empty'}
        />
        {!selectedFile ? (
          <div className="text-center">
            <UploadIcon className="mx-auto h-8 w-8 text-gray-400" />
            <p className="mt-2 text-sm text-gray-400">
              <span className="font-semibold text-indigo-400">Нажмите, чтобы загрузить</span> или перетащите файл
            </p>
            <p className="text-xs text-gray-500">{acceptedFiles.split(',').join(', ')}</p>
          </div>
        ) : (
          <div className="flex items-center gap-4 text-gray-300">
            <DocumentIcon className="h-8 w-8 text-indigo-400" />
            <div className="text-sm">
                <p className="font-medium">{selectedFile.name}</p>
                <p className="text-gray-400">{(selectedFile.size / 1024).toFixed(2)} KB</p>
            </div>
             <button onClick={clearFile} className="text-gray-500 hover:text-red-400 transition-colors ml-4">
                <XCircleIcon />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
