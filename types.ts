export interface SubtitleCue {
  id: number;
  startTimeMs: number;
  endTimeMs: number;
  text: string[];
}

export interface SplitPart {
  partNumber: number;
  startTimeLabel: string;
  endTimeLabel: string;
  content: string; // The raw SRT content for this part
  blobUrl?: string; // Generated on the fly
}

export interface Job {
  id: string;
  fileName: string;
  originalSize: number;
  createdAt: number;
  splitIntervalMinutes: number;
  resetTimestamps: boolean;
  parts: SplitPart[];
}

export type ParseError = {
  line: number;
  message: string;
};