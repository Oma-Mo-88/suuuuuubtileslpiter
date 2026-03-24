import React, { useCallback } from 'react';
import { UploadCloud, FileType } from 'lucide-react';

interface DropZoneProps {
  onFileLoaded: (name: string, content: string, size: number) => void;
}

export const DropZone: React.FC<DropZoneProps> = ({ onFileLoaded }) => {
  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      onFileLoaded(file.name, content, file.size);
    };
    reader.readAsText(file);
    // Reset value so same file can be selected again if needed
    event.target.value = '';
  }, [onFileLoaded]);

  return (
    <div className="relative group">
      <label 
        htmlFor="file-upload" 
        className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-slate-700 rounded-2xl cursor-pointer bg-slate-900/50 hover:bg-slate-800/50 hover:border-indigo-500 hover:text-indigo-400 transition-all duration-300"
      >
        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-slate-400 group-hover:text-indigo-400 transition-colors">
          <UploadCloud className="w-16 h-16 mb-4" />
          <p className="mb-2 text-lg font-medium">
            <span className="font-semibold">Click to upload</span> or drag and drop
          </p>
          <p className="text-sm opacity-70">SRT files only (max 10MB)</p>
        </div>
        <input 
          id="file-upload" 
          type="file" 
          accept=".srt" 
          className="hidden" 
          onChange={handleFileChange}
        />
      </label>
      
      {/* Decorative blurred glow */}
      <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl blur opacity-0 group-hover:opacity-20 transition duration-500 -z-10"></div>
    </div>
  );
};