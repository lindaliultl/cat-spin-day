
export interface Activity {
  id: string;
  text: string;
}

export interface SpinResult {
  activity: string;
  message: string;
  catQuote: string;
}

export type CatState = 'idle' | 'active' | 'running' | 'spinning' | 'cheering' | 'eating' | 'resting';
