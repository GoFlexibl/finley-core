import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  StoryCard,
  StoryEvidence,
  StoryPrograms,
  StoryTermText,
  splitEvidence,
  storyPrograms,
  storyKindWord,
  storyTone,
  MERCHANTS_KEEP_LABEL,
  PARTNER_KEEPS_LABEL,
  type StoryCardTokens,
  type StoryEvidenceRow,
  type StoryProgramRow,
} from './StoryCard';
import type { StoryPlanStep } from './StoryWork';

// The words, without the styles MUI renders around them. The <style> blocks
// emotion injects sit inside the markup, so they are dropped whole first:
// stripping tags alone leaves their CSS text between the words, which splits
// any sentence that happens to contain a styled span.
const words = (html: string) =>
  html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

const TOKENS: StoryCardTokens = {
  card: '#ffffff',
  paper: '#f4f6f9',
  hair: '#e8eaf0',
  hairSoft: '#eef0f5',
  ink: '#1f2a3a',
  inkSoft: '#3a4658',
  muted: '#6b7689',
  faint: '#98a2b3',
  brandDeep: '#3a62cf',
  brandTint: '#eef4ff',
  brandRing: '#d4e3ff',
  shadowCard: '0 1px 2px rgba(20,30,55,.06)',
  shadowHover: '0 6px 22px rgba(20,30,55,.10)',
  pos: '#0e9f6e',
  posBg: '#e6f6ef',
  neg: '#bf3a33',
  negBg: '#fdecea',
  amber: '#b7791f',
  amberBg: '#fdf6e3',
  indigo600: '#4c51bf',
  indigoTint: '#eef0ff',
  rSm: '8px',
  rMd: '12px',
  rLg: '16px',
};

const SPLIT: StoryEvidenceRow[] = [
  { label: 'Identified savings', value: '$2,375,541' },
  {
    label: 'Yours as margin (Flat rate / tiered)',
    value: '$404,338',
    note: 'What they pay does not move, so this saving is margin for you.',
  },
  {
    label: 'Your merchants keep this (Interchange plus)',
    value: '$1,971,203',
    note: 'They are billed the interchange itself.',
  },
  { label: 'Period analysed', value: 'January 2026 to September 2026' },
];

const PROGRAMS: StoryProgramRow[] = [
  { plan_name: 'VI-PURCHASING CREDIT PRODUCT 1', volume_display: '$97,012,458', merchant_count: 2919, bps: 90 },
  { plan_name: 'VI-US BUS TR5 PRD 1', volume_display: '$48,015,896', merchant_count: 3635, bps: 20 },
  { plan_name: 'VI-PURCHASING CARD LEVEL 2', volume_display: '$44,886,161', merchant_count: 1953, bps: 70 },
];

const PLAN: StoryPlanStep[] = [
  { what: 'Ask your acquirer for a sample', detail: 'Which qualifying fields were absent.' },
  { what: 'Enrol each account in CEDP', detail: '' },
];

describe('reading the figures', () => {
  it('matches the two halves on their stem, because each carries its pricing model', () => {
    // The labels arrive as "Yours as margin (Flat rate / tiered)". Matching
    // the whole label would find neither.
    const split = splitEvidence(SPLIT);
    expect(split.lead?.value).toBe('$2,375,541');
    expect(split.mine?.value).toBe('$404,338');
    expect(split.theirs?.value).toBe('$1,971,203');
  });

  it('finds the halves wherever they sit, because the split arrives merchants first', () => {
    const reversed = [SPLIT[0], SPLIT[2], SPLIT[1], SPLIT[3]];
    const split = splitEvidence(reversed);
    expect(split.mine?.value).toBe('$404,338');
    expect(split.theirs?.value).toBe('$1,971,203');
  });

  it('puts an unexplained row under the figures and an explained one beside them', () => {
    const split = splitEvidence([
      ...SPLIT,
      { label: 'Accounts touched', value: '412', note: 'Counted once each.' },
    ]);
    expect(split.plain.map((row) => row.label)).toEqual(['Period analysed']);
    expect(split.explained.map((row) => row.label)).toEqual(['Accounts touched']);
  });

  it('survives a story with nothing in it', () => {
    const split = splitEvidence([]);
    expect(split.lead).toBeNull();
    expect(split.mine).toBeNull();
  });

  it('names the two labels the pipeline writes', () => {
    // A rename on either side silently un-splits the card, so the strings are
    // pinned rather than inferred.
    expect(PARTNER_KEEPS_LABEL).toBe('Yours as margin');
    expect(MERCHANTS_KEEP_LABEL).toBe('Your merchants keep this');
  });
});

describe('reading the programs', () => {
  it('takes every row when every row is whole', () => {
    expect(storyPrograms(PROGRAMS)).toHaveLength(3);
  });

  it('drops the lot when one row is short of a field', () => {
    // A table missing a row reads as the complete account of where the volume
    // is, and is not one.
    const broken = [PROGRAMS[0], { plan_name: 'VI-US BUS TR5 PRD 1', volume_display: '$1', merchant_count: 2 }];
    expect(storyPrograms(broken)).toEqual([]);
  });

  it('drops the lot when a count arrived as a string', () => {
    const broken = [{ ...PROGRAMS[0], merchant_count: '2919' }];
    expect(storyPrograms(broken)).toEqual([]);
  });

  it('takes nothing from what is not a list', () => {
    expect(storyPrograms(undefined)).toEqual([]);
    expect(storyPrograms({ plan_name: 'x' })).toEqual([]);
  });
});

describe('the chip', () => {
  it('colours a risk red and an opportunity green', () => {
    expect(storyTone(TOKENS, 'risk').fg).toBe(TOKENS.neg);
    expect(storyTone(TOKENS, 'opportunity').fg).toBe(TOKENS.pos);
  });

  it('takes the quiet tone for a kind it does not know, rather than claiming green', () => {
    expect(storyTone(TOKENS, 'bananas').fg).toBe(TOKENS.muted);
    expect(storyTone(TOKENS, undefined).fg).toBe(TOKENS.muted);
    expect(storyKindWord(undefined)).toBe('overview');
    expect(storyKindWord('')).toBe('overview');
  });
});

describe('the figures as drawn', () => {
  it('leads with the partner own margin and stands the total beside it', () => {
    const html = words(renderToStaticMarkup(<StoryEvidence rows={SPLIT} tokens={TOKENS} />));
    expect(html.indexOf('$404,338')).toBeLessThan(html.indexOf('$2,375,541'));
  });

  it('writes the merchants half as one line inside the total tile', () => {
    const html = words(renderToStaticMarkup(<StoryEvidence rows={SPLIT} tokens={TOKENS} />));
    expect(html).toContain('Your merchants keep this (Interchange plus): $1,971,203');
  });

  it('puts the period under the figures, not beside them as a third one', () => {
    const html = words(renderToStaticMarkup(<StoryEvidence rows={SPLIT} tokens={TOKENS} />));
    // Its value only: its label as a heading read like another figure.
    expect(html).toContain('January 2026 to September 2026');
    expect(html).not.toContain('Period analysed');
  });

  it('leads with the total when the story carries no split', () => {
    const rows = [{ label: 'Identified savings', value: '$14,813', note: 'Across five programs.' }];
    const html = words(renderToStaticMarkup(<StoryEvidence rows={rows} tokens={TOKENS} />));
    expect(html).toContain('$14,813');
    expect(html).toContain('Across five programs.');
  });

  it('draws nothing at all for a story with no figures', () => {
    expect(renderToStaticMarkup(<StoryEvidence rows={[]} tokens={TOKENS} />)).toBe('');
  });
});

describe('the programs as drawn', () => {
  it('shows three and counts the rest', () => {
    const many = [...PROGRAMS, { plan_name: 'VI-FOURTH', volume_display: '$1', merchant_count: 1, bps: 5 }];
    const html = words(renderToStaticMarkup(<StoryPrograms rows={many} tokens={TOKENS} />));
    expect(html).toContain('VI-PURCHASING CARD LEVEL 2');
    expect(html).not.toContain('VI-FOURTH');
    expect(html).toContain('and one more program');
  });

  it('says programs when there is more than one left over', () => {
    const many = [
      ...PROGRAMS,
      { plan_name: 'VI-FOURTH', volume_display: '$1', merchant_count: 1, bps: 5 },
      { plan_name: 'VI-FIFTH', volume_display: '$1', merchant_count: 1, bps: 5 },
    ];
    expect(words(renderToStaticMarkup(<StoryPrograms rows={many} tokens={TOKENS} />))).toContain('and 2 more programs');
  });

  it('counts nothing when the whole list fits', () => {
    expect(words(renderToStaticMarkup(<StoryPrograms rows={PROGRAMS} tokens={TOKENS} />))).not.toContain('more program');
  });

  it('separates a four-digit merchant count and writes the rate in bps', () => {
    const html = words(renderToStaticMarkup(<StoryPrograms rows={PROGRAMS} tokens={TOKENS} />));
    expect(html).toContain('3,635');
    expect(html).toContain('90 bps');
  });
});

describe('the explanation', () => {
  it('marks a term whether or not it can be asked about', () => {
    const terms = [{ term: 'CEDP', ask: 'What is CEDP?' }];
    const asked = renderToStaticMarkup(<StoryTermText text="Visa calls this CEDP." terms={terms} tokens={TOKENS} onAsk={() => {}} />);
    const read = renderToStaticMarkup(<StoryTermText text="Visa calls this CEDP." terms={terms} tokens={TOKENS} />);
    expect(asked).toContain('<button');
    expect(asked).toContain('Ask Finley what CEDP means');
    // The preview reads the page; it does not click it.
    expect(read).not.toContain('<button');
    expect(words(read)).toContain('CEDP');
  });

  it('matches the longer term first, so one inside another is not broken in half', () => {
    const terms = [
      { term: 'Data Rate', ask: 'What is Data Rate?' },
      { term: 'Data Rate II', ask: 'What is Data Rate II?' },
    ];
    const html = renderToStaticMarkup(<StoryTermText text="Mastercard calls it Data Rate II." terms={terms} tokens={TOKENS} onAsk={() => {}} />);
    expect(html).toContain('Ask Finley what Data Rate II means');
    expect(html).not.toContain('Ask Finley what Data Rate means');
  });

  it('leaves the words alone when there is no jargon to mark', () => {
    expect(renderToStaticMarkup(<StoryTermText text="Plain words." tokens={TOKENS} />)).toBe('Plain words.');
  });
});

describe('the card', () => {
  const full = (
    <StoryCard
      kind="opportunity"
      title="Line-item detail missing from commercial card settlements"
      why="Visa calls this CEDP."
      terms={[{ term: 'CEDP', ask: 'What is CEDP?' }]}
      evidence={SPLIT}
      programs={PROGRAMS}
      plan={PLAN}
      preparedOn="December 3rd, 2026"
      response={<div>We are in</div>}
      tokens={TOKENS}
    />
  );

  it('reads top to bottom in the order a partner needs it', () => {
    const html = words(renderToStaticMarkup(full));
    const at = (text: string) => html.indexOf(text);
    expect(at('opportunity')).toBeLessThan(at('Line-item detail'));
    expect(at('Line-item detail')).toBeLessThan(at('Visa calls this'));
    expect(at('Visa calls this')).toBeLessThan(at('$404,338'));
    expect(at('$404,338')).toBeLessThan(at('Program it lands in'));
    expect(at('Program it lands in')).toBeLessThan(at('The plan'));
    expect(at('The plan')).toBeLessThan(at('We are in'));
  });

  it('puts the date beside the kind, above the title', () => {
    const html = words(renderToStaticMarkup(full));
    expect(html.indexOf('December 3rd, 2026')).toBeLessThan(html.indexOf('Line-item detail'));
  });

  it('makes the title a button only when there is something to open', () => {
    const opens = renderToStaticMarkup(<StoryCard title="T" tokens={TOKENS} onOpen={() => {}} />);
    const sits = renderToStaticMarkup(<StoryCard title="T" tokens={TOKENS} />);
    expect(opens).toContain('<button');
    expect(sits).not.toContain('<button');
  });

  it('renders the summary as the markup the caller sanitised', () => {
    const html = renderToStaticMarkup(<StoryCard title="T" summaryHtml="worth <b>$14,813</b>" tokens={TOKENS} />);
    expect(html).toContain('<b>$14,813</b>');
  });

  it('draws no block, and no gap, for a part the story does not have', () => {
    // An empty wrapper still takes its margin, so the card opens with a space
    // it never explains.
    const bare = renderToStaticMarkup(<StoryCard title="T" tokens={TOKENS} />);
    expect(bare).not.toContain('The plan');
    expect(bare).not.toContain('Program it lands in');
    expect(bare).not.toContain('margin-top:18px');
    expect(bare).not.toContain('margin-top:14px');
  });

  it('takes the answer row as given, because each app wires its own', () => {
    const html = words(renderToStaticMarkup(<StoryCard title="T" tokens={TOKENS} response={<div>Not now</div>} />));
    expect(html).toContain('Not now');
  });
});

describe('the styles that a move quietly loses', () => {
  const TERMS = [{ term: 'CEDP', ask: 'What is CEDP?' }];
  const css = (html: string) => (html.match(/<style[^>]*>[\s\S]*?<\/style>/g) ?? []).join('').replace(/\s+/g, '');

  it('keeps a term at the same weight whether it can be asked about or not', () => {
    // `font: inherit` on the button branch is a shorthand: declared after
    // font-weight it resets it, so the partner's jargon went back to normal
    // weight while the preview's stayed semibold. That is the drift this
    // component exists to make impossible, so both branches are pinned.
    const asked = css(renderToStaticMarkup(<StoryTermText text="Visa calls this CEDP." terms={TERMS} tokens={TOKENS} onAsk={() => {}} />));
    const read = css(renderToStaticMarkup(<StoryTermText text="Visa calls this CEDP." terms={TERMS} tokens={TOKENS} />));
    expect(asked).toContain('font-weight:600');
    expect(read).toContain('font-weight:600');
    // The shorthand must come before the weight, or it undoes it.
    expect(asked.indexOf('font:inherit')).toBeLessThan(asked.indexOf('font-weight:600'));
  });

  it('draws the term as a link in both branches, not as bare words', () => {
    // The old read-branch test only asked that the words were present, which
    // they are in the sentence regardless: it would have passed with the span
    // deleted altogether.
    const read = css(renderToStaticMarkup(<StoryTermText text="Visa calls this CEDP." terms={TERMS} tokens={TOKENS} />));
    expect(read).toContain(TOKENS.brandDeep);
    expect(read).toContain('text-decoration-style:dotted');
  });

  it('lifts under the pointer whether or not the card opens', () => {
    // The partner's card has always drawn this unconditionally.
    const opens = css(renderToStaticMarkup(<StoryCard title="T" tokens={TOKENS} onOpen={() => {}} />));
    const sits = css(renderToStaticMarkup(<StoryCard title="T" tokens={TOKENS} />));
    expect(opens).toContain(':hover');
    expect(sits).toContain(':hover');
    // Only one of them says it is clickable.
    expect(opens).toContain('cursor:pointer');
    expect(sits).not.toContain('cursor:pointer');
  });
});
