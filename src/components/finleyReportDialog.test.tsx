import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FinleyDataRender, FinleyTable, FULL_PAGE_ROWS, pageWithin } from './FinleyDataRender';
import { FinleyReportDialog, FinleyReportView, REPORT_VIEW_CLASS, REPORT_VIEW_Z_INDEX } from './FinleyReportDialog';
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
  it('shows the answer and its full table', () => {
    const html = renderToStaticMarkup(
      <FinleyReportView
        card={{ responseType: 'table', data: accounts(3) }}
        message="GPV per account, January to October 2026."
      />,
    );
    const text = words(html);
    expect(text).toContain('GPV per account, January to October 2026.');
    expect(text).toContain('Account 3');
  });

  it('offers the way back to the side panel', () => {
    const html = renderToStaticMarkup(<FinleyReportView card={null} onClose={() => undefined} />);
    expect(words(html)).toContain('Back to side panel');
  });

  it('sits above the navigation drawer and below menus', () => {
    expect(REPORT_VIEW_Z_INDEX).toBeGreaterThan(1200);
    expect(REPORT_VIEW_Z_INDEX).toBeLessThan(1300);
  });

  it('is not a modal, so the side panel keeps its focus and stays readable', () => {
    const html = renderToStaticMarkup(
      <FinleyReportDialog open onClose={() => undefined} besidePanelWidth={500} card={null} />,
    );
    expect(html).toContain('aria-modal="false"');
    expect(html).toContain(REPORT_VIEW_CLASS);
  });

  it('leaves the side panel free on the right', () => {
    const html = renderToStaticMarkup(
      <FinleyReportDialog open onClose={() => undefined} besidePanelWidth={500} card={null} />,
    );
    expect(html).toMatch(/right:\s*524px/);
    expect(html).toMatch(/right:\s*500px/);
  });

  it('draws nothing while shut', () => {
    const html = renderToStaticMarkup(<FinleyReportDialog open={false} onClose={() => undefined} card={null} />);
    expect(html).toBe('');
  });

  it('says so when there is no table to show yet', () => {
    const html = renderToStaticMarkup(<FinleyReportView card={null} />);
    expect(words(html)).toContain('Ask Finley for a table');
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
