import React from 'react';
import { Box, Typography } from '@mui/material';
import { StoryPlanList, StoryPlanStep } from './StoryWork';

/**
 * The card a partner reads on their feed, and the card an admin approves
 * before the partner ever sees it.
 *
 * It lives here because it was written twice: once in ui-app-new as the thing
 * the partner is served, once in ui-admin-portal as a preview of that thing.
 * A preview whose whole purpose is to show what the partner will read is
 * worth nothing the moment it stops matching, and it did stop matching. The
 * partner's card was redesigned and the preview was not, so for weeks an
 * admin approved a card nobody received: one banner where the partner saw two
 * tiles, no table of programs at all, no plan, and the explanation boxed under
 * a heading the partner's card had dropped. Each of those was then fixed by
 * hand in the second copy, which is the same mistake with a shorter fuse.
 *
 * So the presentation is here and there is one of it. What is not here is
 * anything that talks to a backend: the row the partner answers with is taken
 * as a slot, because the partner app posts an answer and the admin portal has
 * nowhere to post it; sanitising is the caller's, because each app carries its
 * own DOMPurify and this package should not; and asking Finley about a term is
 * a callback, absent in the preview, where the words are read and not clicked.
 *
 * Figures are the backend's own strings. Nothing here computes or formats a
 * partner's money.
 */

/** The colours the card draws itself in. The app passes its own design tokens,
 * as StoryWorkBlock already takes them, so there is no theme to agree on
 * across two repos - only a shape. */
export interface StoryCardTokens {
  /** The card's own surface, against the page's `paper`. */
  card: string;
  /** The page behind it, reused for the programs table's own panel. */
  paper: string;
  hair: string;
  hairSoft: string;
  ink: string;
  inkSoft: string;
  muted: string;
  faint: string;
  /** A glossary term, and the filled answer below it. */
  brandDeep: string;
  /** The fill and border of the tile that leads. */
  brandTint: string;
  brandRing: string;
  shadowCard: string;
  /** Lifted while the pointer is over a card that opens. */
  shadowHover: string;
  /** The chip's five tones. */
  pos: string;
  posBg: string;
  neg: string;
  negBg: string;
  /** Also what a program's rate is written in. */
  amber: string;
  amberBg: string;
  indigo600: string;
  indigoTint: string;
  rSm: string;
  rMd: string;
  rLg: string;
}

/** One row of the card's figures.
 *
 * `note` is one sentence saying what the row means, where the backend sent
 * one. It is written beside the rule that decides the figure, so the words
 * cannot drift from it. Absent on rows that explain themselves, like the
 * total and the period. */
export interface StoryEvidenceRow {
  label: string;
  value: string;
  note?: string;
}

/** One plan a story's volume is landing in now, as the backend sends it. */
export interface StoryProgramRow {
  plan_name: string;
  volume_display: string;
  merchant_count: number;
  bps: number;
}

/**
 * A piece of jargon in the explanation that should be able to explain itself:
 * every occurrence of `term` becomes a control that puts `ask` to Finley.
 * Labels are left alone; a figure's label is not a place for a link.
 */
export interface StoryTerm {
  term: string;
  ask: string;
}

/**
 * The two labels the split arrives under.
 *
 * Matched on their stem, because each carries the pricing model after it in
 * brackets, and because the split arrives merchants first, either half can be
 * missing, and the period sits in the same list. Position is therefore not
 * something to read them by.
 *
 * These are a copy of `_KEEPS` in the pipeline's lever_story.py, which is what
 * writes them. Renaming them there without renaming them here silently
 * un-splits the card, so change the two together.
 */
export const PARTNER_KEEPS_LABEL = 'Yours as margin';
export const MERCHANTS_KEEP_LABEL = 'Your merchants keep this';

export interface StoryEvidenceSplit {
  /** The total, which is always row one. */
  lead: StoryEvidenceRow | null;
  /** What lands on the partner's own margin. */
  mine: StoryEvidenceRow | null;
  /** What lands on their merchants' bills. */
  theirs: StoryEvidenceRow | null;
  /** Rows the backend explained, which stand beside the figures. */
  explained: StoryEvidenceRow[];
  /** Rows it did not, which are qualifiers and sit under them. */
  plain: StoryEvidenceRow[];
}

/**
 * The evidence rows read as the figures they are.
 *
 * One reading, used by the card and by the finding page, so the two can never
 * disagree about which figure leads.
 */
export const splitEvidence = (rows: StoryEvidenceRow[]): StoryEvidenceSplit => {
  const [lead, ...rest] = rows;
  const mine = rest.find((row) => row.label.startsWith(PARTNER_KEEPS_LABEL)) ?? null;
  const theirs = rest.find((row) => row.label.startsWith(MERCHANTS_KEEP_LABEL)) ?? null;
  const others = rest.filter((row) => row !== mine && row !== theirs);
  return {
    lead: lead ?? null,
    mine,
    theirs,
    explained: others.filter((row) => row.note),
    plain: others.filter((row) => !row.note),
  };
};

/**
 * The programs an item carries, checked rather than trusted.
 *
 * All of the rows or none: a table missing a row reads as a complete account
 * of where the volume is, and is not one.
 *
 * The plan name is the processor's own string and is not tidied here. A
 * partner checking the figure searches their settlement file for it, and a
 * name we made prettier is a name they cannot find.
 */
export const storyPrograms = (value: unknown): StoryProgramRow[] => {
  if (!Array.isArray(value)) return [];
  const rows: StoryProgramRow[] = [];
  for (const row of value) {
    if (!row || typeof row !== 'object') return [];
    const { plan_name, volume_display, merchant_count, bps } = row as Record<string, unknown>;
    if (typeof plan_name !== 'string' || !plan_name) return [];
    if (typeof volume_display !== 'string' || !volume_display) return [];
    if (typeof merchant_count !== 'number' || typeof bps !== 'number') return [];
    rows.push({ plan_name, volume_display, merchant_count, bps });
  }
  return rows;
};

const evidenceLabel = (tokens: StoryCardTokens) => ({
  fontSize: 10.5,
  fontWeight: 700,
  letterSpacing: '.075em',
  textTransform: 'uppercase' as const,
  color: tokens.faint,
  lineHeight: 1.35,
});

/** The sentence under a figure. Quieter than the figure it explains: it is
 * there for the reader who stops, not for the one who scans. */
const evidenceNote = (tokens: StoryCardTokens) => ({
  fontSize: 12.5,
  lineHeight: 1.55,
  color: tokens.muted,
  marginTop: '6px',
});

/**
 * The explanation, with its jargon able to explain itself.
 *
 * With `onAsk` each term is a button that puts its question to Finley. Without
 * one the terms are drawn the same but are not controls, which is what the
 * admin's preview wants: it previews a page, and the question is the
 * partner's to ask.
 */
export const StoryTermText: React.FC<{
  text: string;
  terms?: StoryTerm[];
  tokens: StoryCardTokens;
  onAsk?: (ask: string) => void;
}> = ({ text, terms, tokens, onAsk }) => {
  if (!terms?.length) return <>{text}</>;

  // Longest first, so a term that contains another is matched whole rather
  // than broken in half by its own substring.
  const byLength = [...terms].filter((term) => term.term).sort((a, b) => b.term.length - a.term.length);
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  let key = 0;

  const look = {
    color: tokens.brandDeep,
    fontWeight: 600,
    textDecoration: 'underline',
    textDecorationStyle: 'dotted' as const,
    textUnderlineOffset: '2px',
  };

  while (cursor < text.length) {
    let next: StoryTerm | null = null;
    let at = -1;
    for (const candidate of byLength) {
      const found = text.indexOf(candidate.term, cursor);
      if (found !== -1 && (at === -1 || found < at)) {
        at = found;
        next = candidate;
      }
    }
    if (!next) break;
    if (at > cursor) nodes.push(text.slice(cursor, at));
    const term = next;
    nodes.push(
      onAsk ? (
        <Box
          key={`t${key++}`}
          component="button"
          type="button"
          // The title's hit area covers the card, so without this the click
          // asks Finley and then opens the card over the answer.
          onClick={(event: React.MouseEvent) => {
            event.stopPropagation();
            onAsk(term.ask);
          }}
          aria-label={`Ask Finley what ${term.term} means`}
          sx={{
            // `font` is a shorthand and resets font-weight, so it goes FIRST:
            // spread after `look` it quietly took the term's 600 back off, and
            // the partner's jargon lost its weight while the admin preview,
            // which has no button branch, kept it.
            font: 'inherit',
            ...look,
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            '&:hover': { color: tokens.indigo600, textDecorationStyle: 'solid' },
            '&:focus-visible': { outline: `2px solid ${tokens.brandRing}`, outlineOffset: '2px', borderRadius: '2px' },
          }}
        >
          {term.term}
        </Box>
      ) : (
        <Box key={`t${key++}`} component="span" sx={look}>
          {term.term}
        </Box>
      ),
    );
    cursor = at + term.term.length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return <>{nodes}</>;
};

/**
 * The figures.
 *
 * What lands on the partner's own margin leads, because that is the figure
 * their finance team recognises, and the total stands beside it in a quieter
 * tile. The merchants' half is a line inside that tile rather than a third
 * figure: both halves carry a sentence, but a second one under there would
 * weigh more than the figure it explains.
 *
 * With no split the total leads on its own.
 */
export const StoryEvidence: React.FC<{ rows: StoryEvidenceRow[]; tokens: StoryCardTokens }> = ({ rows, tokens }) => {
  const { lead, mine, theirs, explained, plain } = splitEvidence(rows);
  if (!lead) return null;
  const LABEL = evidenceLabel(tokens);
  const NOTE = evidenceNote(tokens);

  return (
    <Box>
      {mine ? (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <Box
            sx={{
              flex: '1.1 1 200px',
              minWidth: 0,
              background: tokens.brandTint,
              border: `1px solid ${tokens.brandRing}`,
              borderRadius: tokens.rMd,
              padding: '14px 16px',
            }}
          >
            <Typography sx={LABEL}>{mine.label}</Typography>
            <Typography
              sx={{ fontSize: 27, fontWeight: 700, letterSpacing: '-.022em', color: tokens.ink, marginTop: '4px', lineHeight: 1.15 }}
            >
              {mine.value}
            </Typography>
            {mine.note && <Typography sx={NOTE}>{mine.note}</Typography>}
          </Box>

          <Box sx={{ flex: '1 1 180px', minWidth: 0, border: `1px solid ${tokens.hair}`, borderRadius: tokens.rMd, padding: '14px 16px' }}>
            <Typography sx={LABEL}>{lead.label}</Typography>
            <Typography
              sx={{ fontSize: 21, fontWeight: 700, letterSpacing: '-.02em', color: tokens.inkSoft, marginTop: '4px', lineHeight: 1.15 }}
            >
              {lead.value}
            </Typography>
            {theirs && (
              <Typography sx={NOTE}>
                {theirs.label}: {theirs.value}
              </Typography>
            )}
            {plain.map((row) => (
              <Typography key={row.label} sx={{ fontSize: 12, color: tokens.muted, marginTop: '4px' }}>
                {row.value}
              </Typography>
            ))}
          </Box>
        </Box>
      ) : (
        <Box
          sx={{
            background: tokens.brandTint,
            border: `1px solid ${tokens.brandRing}`,
            borderRadius: tokens.rMd,
            padding: '14px 16px',
          }}
        >
          <Typography sx={LABEL}>{lead.label}</Typography>
          <Typography
            sx={{ fontSize: 27, fontWeight: 700, letterSpacing: '-.022em', color: tokens.ink, marginTop: '4px', lineHeight: 1.15 }}
          >
            {lead.value}
          </Typography>
          {lead.note && <Typography sx={NOTE}>{lead.note}</Typography>}
          {plain.map((row) => (
            <Typography key={row.label} sx={{ fontSize: 12, color: tokens.muted, marginTop: '4px' }}>
              {row.value}
            </Typography>
          ))}
        </Box>
      )}

      {explained.length > 0 && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(158px, 1fr))',
            columnGap: '20px',
            rowGap: '14px',
            marginTop: '16px',
          }}
        >
          {explained.map((row) => (
            <Box key={row.label} sx={{ borderTop: `1px solid ${tokens.hairSoft}`, paddingTop: '9px' }}>
              <Typography sx={LABEL}>{row.label}</Typography>
              <Typography sx={{ fontSize: 15.5, fontWeight: 700, color: tokens.ink, marginTop: '3px', lineHeight: 1.3 }}>
                {row.value}
              </Typography>
              {row.note && <Typography sx={NOTE}>{row.note}</Typography>}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
};

/** How many plans the card draws before it starts counting. A card is
 * scanned; the whole list belongs on the finding page. */
export const PROGRAMS_SHOWN = 3;

// Tabular numerals, so a column of figures lines up down the page.
const FIGURES = { fontFamily: 'Roboto, sans-serif', fontVariantNumeric: 'tabular-nums' as const };

/** Where a story's volume is landing now, a row to a plan.
 *
 * The plan name is the processor's own string, in the numeric face the rest of
 * the figures use, because that is what a partner searches their settlement
 * file for. */
export const StoryPrograms: React.FC<{ rows: StoryProgramRow[]; tokens: StoryCardTokens }> = ({ rows, tokens }) => {
  if (!rows.length) return null;
  const shown = rows.slice(0, PROGRAMS_SHOWN);
  const more = rows.length - shown.length;
  const CELL = { fontSize: 12.5, color: tokens.inkSoft, padding: '8px 0' };
  const HEAD = {
    fontSize: 10.5,
    fontWeight: 700,
    letterSpacing: '.07em',
    textTransform: 'uppercase' as const,
    color: tokens.muted,
    padding: '0 0 7px',
  };

  return (
    <Box sx={{ background: tokens.paper, borderRadius: tokens.rMd, padding: '12px 14px' }}>
      <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse' }}>
        <Box component="thead">
          <Box component="tr">
            <Box component="th" scope="col" sx={{ ...HEAD, textAlign: 'left' }}>
              Program it lands in
            </Box>
            <Box component="th" scope="col" sx={{ ...HEAD, textAlign: 'right' }}>
              Volume
            </Box>
            <Box component="th" scope="col" sx={{ ...HEAD, textAlign: 'right' }}>
              Merchants
            </Box>
            <Box component="th" scope="col" sx={{ ...HEAD, textAlign: 'right' }}>
              Costs you
            </Box>
          </Box>
        </Box>
        <Box component="tbody">
          {shown.map((row) => (
            <Box component="tr" key={row.plan_name} sx={{ borderTop: `1px solid ${tokens.hairSoft}` }}>
              <Box component="td" sx={{ ...CELL, fontFamily: 'Roboto, sans-serif', color: tokens.ink }}>
                {row.plan_name}
              </Box>
              <Box component="td" sx={{ ...CELL, textAlign: 'right', ...FIGURES }}>
                {row.volume_display}
              </Box>
              <Box component="td" sx={{ ...CELL, textAlign: 'right', ...FIGURES }}>
                {row.merchant_count.toLocaleString('en-US')}
              </Box>
              <Box component="td" sx={{ ...CELL, textAlign: 'right', ...FIGURES, fontWeight: 700, color: tokens.amber }}>
                {row.bps} bps
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
      {more > 0 && (
        <Typography sx={{ fontSize: 12, color: tokens.muted, marginTop: '8px' }}>
          {more === 1 ? 'and one more program' : `and ${more} more programs`}
        </Typography>
      )}
    </Box>
  );
};

/** The chip's colour, by the kind the backend authored. An unknown or missing
 * kind takes the quiet tone rather than claiming the green one. */
export const storyTone = (tokens: StoryCardTokens, kind?: string): { bg: string; fg: string } => {
  const tones: Record<string, { bg: string; fg: string }> = {
    opportunity: { bg: tokens.posBg, fg: tokens.pos },
    risk: { bg: tokens.negBg, fg: tokens.neg },
    cost: { bg: tokens.amberBg, fg: tokens.amber },
    growth: { bg: tokens.indigoTint, fg: tokens.indigo600 },
    overview: { bg: tokens.hairSoft, fg: tokens.muted },
  };
  return tones[kind ?? ''] ?? tones.overview;
};

/** The word on the chip. Falls back with the tone above, so the two can never
 * say different things. */
export const storyKindWord = (kind?: string): string => kind || 'overview';

export interface StoryCardProps {
  /** opportunity, risk, cost, growth or overview. Anything else draws quiet. */
  kind?: string;
  title: string;
  /** The summary, ALREADY SANITISED by the caller: this package carries no
   * DOMPurify, and each app has its own. Pass plain text and it renders as
   * plain text. */
  summaryHtml?: string;
  /** The one paragraph the card is. */
  why?: string;
  terms?: StoryTerm[];
  evidence?: StoryEvidenceRow[];
  programs?: StoryProgramRow[];
  plan?: StoryPlanStep[];
  /** The day the figures were worked out, as the caller writes it. A partner
   * reading money is entitled to know how old it is before they read it. */
  preparedOn?: string;
  /** What the reader does about it, drawn last and drawing its own rule. Taken
   * as a slot because the partner app posts an answer and the admin portal has
   * nowhere to post one. */
  response?: React.ReactNode;
  tokens: StoryCardTokens;
  /** Makes the title the card's one control, with a hit area over the whole
   * card. Absent and the title is a heading. */
  onOpen?: () => void;
  /** Makes each glossary term a question for Finley. Absent and they are read,
   * not clicked. */
  onAskTerm?: (ask: string) => void;
}

export const StoryCard: React.FC<StoryCardProps> = ({
  kind,
  title,
  summaryHtml,
  why,
  terms,
  evidence,
  programs,
  plan,
  preparedOn,
  response,
  tokens,
  onOpen,
  onAskTerm,
}) => {
  const tone = storyTone(tokens, kind);
  const rows = evidence ?? [];
  const programRows = programs ?? [];
  const planSteps = plan ?? [];

  return (
    <Box
      className="card"
      // No onClick here, and the card is deliberately NOT a button itself: it
      // contains the glossary links, and a role of button around them is
      // flattened by screen readers and swallows their Enter and Space. The
      // title below is the control, and its stretched ::after is the hit area,
      // so clicking anywhere still opens the card and the keyboard has exactly
      // one thing to reach.
      sx={{
        background: tokens.card,
        border: `1px solid ${tokens.hair}`,
        borderRadius: tokens.rLg,
        padding: '22px 24px 20px',
        marginTop: '16px',
        boxShadow: tokens.shadowCard,
        position: 'relative',
        transition: 'box-shadow .2s ease, border-color .2s ease',
        // Unconditional, as the partner's card has always drawn it. A card
        // with nothing behind it lifting under the pointer is arguably a
        // promise it cannot keep, but that is a product decision and not one
        // to smuggle into a move.
        '&:hover': { boxShadow: tokens.shadowHover, borderColor: tokens.brandRing },
        ...(onOpen ? { cursor: 'pointer' } : {}),
        '&:focus-visible': { outline: `2px solid ${tokens.brandRing}`, outlineOffset: 2 },
      }}
    >
      {/* The day the figures were worked out sits here, beside what kind of
          card this is, because a partner reading money is entitled to know how
          old it is before they read it rather than after. */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: 10.5,
            fontWeight: 700,
            letterSpacing: '.08em',
            textTransform: 'uppercase',
            padding: '5px 10px',
            borderRadius: '999px',
            background: tone.bg,
            color: tone.fg,
          }}
        >
          <Box sx={{ width: 5, height: 5, borderRadius: '50%', background: tone.fg }} />
          {storyKindWord(kind)}
        </Box>
        {preparedOn && <Typography sx={{ fontSize: 12, color: tokens.muted, whiteSpace: 'nowrap' }}>{preparedOn}</Typography>}
      </Box>

      {/* The title IS the control. The card used to be clickable with a button
          under it saying so, which is the same thing twice. One element does
          both now - the ::after stretches over the card, so a click anywhere
          lands on it and a screen reader is offered one link, named by the
          story's own title. */}
      <Typography
        component={onOpen ? 'button' : 'div'}
        type={onOpen ? 'button' : undefined}
        onClick={onOpen}
        sx={{
          display: 'block',
          width: '100%',
          fontSize: 19,
          fontWeight: 700,
          lineHeight: 1.32,
          letterSpacing: '-.012em',
          color: tokens.ink,
          margin: '14px 0 8px',
          ...(onOpen
            ? {
                appearance: 'none',
                background: 'none',
                border: 0,
                padding: 0,
                textAlign: 'left',
                fontFamily: 'inherit',
                cursor: 'pointer',
                '&::after': { content: '""', position: 'absolute', inset: 0, borderRadius: tokens.rLg },
                // The ring belongs round the card, which is what the title
                // opens, so it is drawn on the stretched layer rather than
                // round the words.
                '&:focus-visible': { outline: 'none' },
                '&:focus-visible::after': { outline: `2px solid ${tokens.brandRing}`, outlineOffset: 2 },
              }
            : {}),
        }}
      >
        {title}
      </Typography>

      {/* Only when there is one. A story says what it has to say once, in the
          block below, and an empty paragraph still took its line between the
          title and the figures. */}
      {summaryHtml && (
        <Typography
          sx={{
            fontSize: 14.5,
            lineHeight: 1.65,
            color: tokens.inkSoft,
            '& b': { fontWeight: 600, color: tokens.ink },
          }}
          dangerouslySetInnerHTML={{ __html: summaryHtml }}
        />
      )}

      {/* Where a reader expects it: under the title and above the figures. It
          was a panel headed "Finley explains", which made the card say the
          same thing twice over, once as a summary and once as an explanation.
          pre-line so a why written in paragraphs reads as paragraphs. position
          relative so the glossary terms stay above the title's stretched
          ::after and remain clickable. */}
      {why && (
        <Box
          sx={{
            position: 'relative',
            marginTop: '12px',
            fontSize: 14.5,
            color: tokens.inkSoft,
            lineHeight: 1.65,
            whiteSpace: 'pre-line',
          }}
        >
          <StoryTermText text={why} terms={terms} tokens={tokens} {...(onAskTerm ? { onAsk: onAskTerm } : {})} />
        </Box>
      )}

      {rows.length > 0 && (
        <Box sx={{ marginTop: '18px' }}>
          <StoryEvidence rows={rows} tokens={tokens} />
        </Box>
      )}

      {programRows.length > 0 && (
        <Box sx={{ marginTop: '14px' }}>
          <StoryPrograms rows={programRows} tokens={tokens} />
        </Box>
      )}

      {/* The work, between the figures and the answer: a partner should know
          what they are agreeing to before they reach it. position relative so
          it stays above the title's stretched hit area. */}
      {planSteps.length > 0 && (
        <Box sx={{ position: 'relative', marginTop: '18px' }}>
          <Typography
            sx={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.09em', textTransform: 'uppercase', color: tokens.inkSoft }}
          >
            The plan
          </Typography>
          <Box sx={{ marginTop: '10px' }}>
            <StoryPlanList plan={planSteps} tokens={tokens} />
          </Box>
        </Box>
      )}

      {/* Last, because it is what the reader does once they have read the
          rest. It draws its own rule above itself. */}
      {response}
    </Box>
  );
};
