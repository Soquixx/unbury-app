export type Category = 'Code' | 'Deadline' | 'Event' | 'Place' | 'Check this';

export type CardStatus = 'pending' | 'do' | 'dump';

export type AppView = 'desk' | 'saved' | 'recap';

export interface ScreenshotCard {
  id: string;
  sessionId: string;
  fileName: string;
  imageDataUrl: string;
  rawText: string;
  category: Category;
  title: string;
  code: string;
  dateISO: string;
  time: string;
  location: string;
  notes: string;
  status: CardStatus;
  tiltDeg: number;
  createdAt: number;
  decidedAt?: number;
}

export interface OcrProgress {
  stage: 'loading' | 'reading' | 'done';
  currentIndex: number;
  total: number;
  fileName: string;
  itemProgress: number;
  overallProgress: number;
  error?: string;
}

export interface RecapCounts {
  totalReviewed: number;
  kept: number;
  dumped: number;
  byCategory: Record<Category, number>;
  keptByCategory: Record<Category, number>;
}
