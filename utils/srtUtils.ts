import { SubtitleCue } from '../types';

// Helper: 00:00:01,500 -> 1500 (ms)
export const timeToMs = (timeString: string): number => {
  const [h, m, sWithMs] = timeString.split(':');
  const [s, ms] = sWithMs.split(',');
  
  return (
    parseInt(h, 10) * 3600000 +
    parseInt(m, 10) * 60000 +
    parseInt(s, 10) * 1000 +
    parseInt(ms, 10)
  );
};

// Helper: 1500 -> 00:00:01,500
export const msToTime = (ms: number): string => {
  const date = new Date(ms);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const milli = ms % 1000;

  const pad = (num: number, size: number) => num.toString().padStart(size, '0');

  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)},${pad(milli, 3)}`;
};

export const parseSRT = (content: string): SubtitleCue[] => {
  // Normalize line endings
  const normalizedContent = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalizedContent.split('\n\n');
  
  const cues: SubtitleCue[] = [];

  blocks.forEach((block) => {
    const lines = block.trim().split('\n');
    if (lines.length < 2) return; // Skip empty or malformed blocks

    // First line is ID (sometimes missing in bad files, but standard requires it)
    // Second line is timestamp: 00:00:00,000 --> 00:00:00,000
    
    let timeLineIndex = 1;
    let id = parseInt(lines[0], 10);

    // Heuristic: if line 0 is strictly a number, it's the ID. 
    // If not, maybe the ID is missing and line 0 is the timestamp.
    if (isNaN(id) || lines[0].includes('-->')) {
       // Check if line 0 is the timestamp
       if (lines[0].includes('-->')) {
         timeLineIndex = 0;
         id = cues.length + 1; // Auto-generate ID
       } else {
         // Invalid block?
         return; 
       }
    }

    const timeLine = lines[timeLineIndex];
    if (!timeLine.includes('-->')) return;

    const [startStr, endStr] = timeLine.split('-->').map(t => t.trim());
    const startTimeMs = timeToMs(startStr);
    const endTimeMs = timeToMs(endStr);
    const text = lines.slice(timeLineIndex + 1);

    cues.push({
      id,
      startTimeMs,
      endTimeMs,
      text
    });
  });

  return cues;
};

export const stringifySRT = (cues: SubtitleCue[]): string => {
  return cues.map((cue, index) => {
    return `${index + 1}\n${msToTime(cue.startTimeMs)} --> ${msToTime(cue.endTimeMs)}\n${cue.text.join('\n')}`;
  }).join('\n\n');
};
