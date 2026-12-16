import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FinleyDataRender, FinleyTable, FULL_PAGE_ROWS, pageWithin } from './FinleyDataRender';
import {
  FinleyReportBackdrop,
  FULL_TABLE_CLASS,
  REPORT_PANEL_SX,
  REPORT_READING_WIDTH,
  REPORT_VIEW_CLASS,
  REPORT_VIEW_Z_INDEX,
} from './finleyReportPanel';
import type { FinleyTableData } from '../types';

// The words, without the styles MUI renders around them (as storyCard.test.tsx reads them).
const words = (html: string) =>
  html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

const accounts = (n: number): FinleyTableData => ({
  columns: ['account_name', 'gpv'],
  rows: Array.from({ length: n }, (_, i) => ({ account_name: `Account ${i + 1}`, gpv: 1000 - i })),
});

describe('the Open button on a table answer', () => {
  it('shows when the app can open the large view, on a wide screen only', () => {
    const html = renderToStaticMarkup(
      <FinleyDataRender responseType="table" data={accounts(3)} onOpen={() => undefined} />,
    );
    expect(words(html)).toContain('Open');
    expect(html).toMatch(/display:\s*none/);
  });

  it('is not drawn when the app gives no way to open it', () => {
    const html = renderToStaticMarkup(<FinleyDataRender responseType="table" data={accounts(3)} />);
    expect(words(html)).not.toContain('Open');
  });

  it('is not drawn on a KPI', () => {
    const html = renderToStaticMarkup(
      <FinleyDataRender responseType="kpi" data={{ label: 'gpv', value: 5 }} onOpen={() => undefined} />,
    );
    expect(words(html)).not.toContain('Open');
  });
});

describe('the full table', () => {
  const html = renderToStaticMarkup(<FinleyTable data={accounts(250)} enableSort={false} full />);
  const text = words(html);

  it('shows a whole page of rows, not the 10-row preview', () => {
    expect(text).toContain(`Account ${FULL_PAGE_ROWS} `);
    expect(text).not.toContain(`Account ${FULL_PAGE_ROWS + 1} `);
    expect(text).not.toContain('Previewing the first');
  });

  it('says where the page is in the whole result', () => {
    expect(text).toContain(`1-${FULL_PAGE_ROWS} of 250`);
  });

  it('lines figures up on the right and names on the left', () => {
    expect(html).toMatch(/<th[^>]*align[^>]*right[^>]*>[\s\S]*?Gpv/i);
  });

  it('keeps the first column in view when the table scrolls sideways', () => {
    expect(html).toMatch(/position:\s*sticky;[^}]*left:\s*0/);
  });
});

describe('the large view', () => {
  it('shows every row of the table a page at a time, with the way back', () => {
    const html = renderToStaticMarkup(
      <FinleyDataRender responseType="table" data={accounts(250)} full onBack={() => undefined} onOpen={() => undefined} />,
    );
    const text = words(html);
    expect(text).toContain(`1-${FULL_PAGE_ROWS} of 250`);
    expect(text).toContain('Back to side panel');
    expect(text).not.toContain('Open');
  });

  it('offers no way back in the side panel', () => {
    const html = renderToStaticMarkup(
      <FinleyDataRender responseType="table" data={accounts(3)} onBack={() => undefined} />,
    );
    expect(words(html)).not.toContain('Back to side panel');
  });

  it('keeps the table to a scrolling window, so its header stays in view inside the chat', () => {
    const html = renderToStaticMarkup(<FinleyTable data={accounts(250)} enableSort={false} full />);
    expect(html).toMatch(/max-height:\s*60vh/);
  });

  it('grows the side panel across the window, above the navigation drawer and below menus', () => {
    expect(REPORT_VIEW_Z_INDEX).toBeGreaterThan(1200);
    expect(REPORT_PANEL_SX.zIndex).toBeGreaterThan(REPORT_VIEW_Z_INDEX);
    expect(REPORT_PANEL_SX.zIndex).toBeLessThan(1300);
    expect(REPORT_PANEL_SX).toMatchObject({ left: 24, right: 24, top: 24, bottom: 24 });
  });

  it('dims the page behind the grown panel', () => {
    const html = renderToStaticMarkup(<FinleyReportBackdrop open onClose={() => undefined} />);
    expect(html).toContain(REPORT_VIEW_CLASS);
    expect(html).toMatch(/z-index:\s*1250/);
  });

  it('draws nothing while shut', () => {
    expect(renderToStaticMarkup(<FinleyReportBackdrop open={false} onClose={() => undefined} />)).toBe('');
  });
});

describe('the page shown when the table changes', () => {
  it('stays on the page asked for while it exists', () => {
    expect(pageWithin(2, 250)).toBe(2);
  });

  it('falls back to the last page when a shorter answer replaces the table', () => {
    expect(pageWithin(4, 40)).toBe(0);
    expect(pageWithin(4, 150)).toBe(1);
  });

  it('is the first page of an empty table', () => {
    expect(pageWithin(3, 0)).toBe(0);
  });
});

// The large view can be opened from the chat header with no table on screen. The
// conversation then reads as a centred column instead of running edge to edge; only
// the table shown in full takes the whole width.
describe('the large view without a table', () => {
  const [selector, rule] = Object.entries(REPORT_PANEL_SX).find(([, v]) => typeof v === 'object')!;

  it('keeps the welcome, the messages and everything in the composer to a reading width', () => {
    for (const target of ['.fly-welcome', '.fly-msg', '.fly-composer > *']) {
      expect(selector).toContain(`& ${target}`);
    }
    expect(rule).toEqual({ maxWidth: REPORT_READING_WIDTH, marginLeft: 'auto', marginRight: 'auto' });
    expect(REPORT_READING_WIDTH).toBeGreaterThan(600);
    expect(REPORT_READING_WIDTH).toBeLessThan(1000);
  });

  it('leaves the message holding the full table at the whole width', () => {
    expect(selector).toContain(`& .fly-msg:not(:has(.${FULL_TABLE_CLASS}))`);
    const full = renderToStaticMarkup(<FinleyTable data={accounts(3)} enableSort={false} full />);
    const preview = renderToStaticMarkup(<FinleyTable data={accounts(3)} enableSort={false} />);
    expect(full).toContain(FULL_TABLE_CLASS);
    expect(preview).not.toContain(FULL_TABLE_CLASS);
  });
});
