import { describe, expect, it } from 'vitest';
import { latestTableAnswer } from './chatHelpers';

type M = { id: string; role: string; responseType?: string; data?: unknown; pending?: boolean };
const table = (id: string, extra: Partial<M> = {}): M => ({
  id,
  role: 'assistant',
  responseType: 'table',
  data: { columns: ['account_name'], rows: [] },
  ...extra,
});

describe('latestTableAnswer', () => {
  it('is the latest table answer, so a refinement replaces the table', () => {
    const messages: M[] = [
      table('first'),
      { id: 'q', role: 'user' },
      table('second'),
      { id: 'kpi', role: 'assistant', responseType: 'kpi', data: { label: 'gpv', value: 1 } },
    ];
    expect(latestTableAnswer(messages)?.id).toBe('second');
  });

  it('is null before the first table answer', () => {
    expect(latestTableAnswer([])).toBeNull();
  });

  it('skips a placeholder still waiting for its slow query', () => {
    expect(latestTableAnswer([table('done'), table('waiting', { pending: true })])?.id).toBe('done');
  });
});
