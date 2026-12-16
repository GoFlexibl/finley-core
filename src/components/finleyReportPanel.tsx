import React, { useEffect } from 'react';
import { Box } from '@mui/material';

/**
 * The large view is the app's own Finley side panel, grown across the window: the
 * same conversation and message box, with the latest table answer shown in full
 * (FinleyDataRender `full`). Nothing is shown twice and nothing is remounted, so
 * what the panel keeps in its own state (a page's context, an admin's teach mode,
 * a pending answer) carries on.
 *
 * The view can be open with no table on screen (the apps' chat header opens it at any
 * time). The conversation then reads as a centred column, REPORT_READING_WIDTH wide,
 * and only the message holding the full table takes the whole width. The skin's
 * welcome and composer are centred as they are; the app marks everything else it
 * draws in the panel (each message row, its prompt cards) with the skin's `fly-msg`
 * class.
 *
 * The app spreads REPORT_PANEL_SX over its panel's position while the view is open,
 * and draws FinleyReportBackdrop behind it: the dimmed page closes the view on a
 * click, and Escape closes it too. Apps whose panel collapses on an outside click
 * should ignore clicks inside REPORT_VIEW_CLASS.
 */

/** The dimmed page, above the app's navigation drawer (MUI drawers: 1200); the
 * grown panel sits one above it. Both stay below menus and popovers (1300). */
export const REPORT_VIEW_Z_INDEX = 1250;
/** On the dimmed page behind the grown panel, for an app's outside-click checks. */
export const REPORT_VIEW_CLASS = 'finley-report-view';

const GUTTER = 24;

/** How wide the conversation reads in the large view (px): a line of text stays
 * readable on a wide window. */
export const REPORT_READING_WIDTH = 820;
/** On the table shown in full, so its message keeps the whole width. */
export const FULL_TABLE_CLASS = 'fly-table-full';

/** The side panel's position while it is the large view. */
export const REPORT_PANEL_SX = {
  top: GUTTER,
  bottom: GUTTER,
  left: GUTTER,
  right: GUTTER,
  width: 'auto',
  height: 'auto',
  zIndex: REPORT_VIEW_Z_INDEX + 1, // over its own dimmed page
  borderRadius: '12px',
  [`& .fly-welcome, & .fly-composer > *, & .fly-msg:not(:has(.${FULL_TABLE_CLASS}))`]: {
    maxWidth: REPORT_READING_WIDTH,
    marginLeft: 'auto',
    marginRight: 'auto',
  },
} as const;

export interface FinleyReportBackdropProps {
  open: boolean;
  /** Back to the side panel (a click on the dimmed page, or Escape). */
  onClose: () => void;
}

export const FinleyReportBackdrop: React.FC<FinleyReportBackdropProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <Box
      className={REPORT_VIEW_CLASS}
      onClick={onClose}
      aria-hidden
      sx={{ position: 'fixed', inset: 0, zIndex: REPORT_VIEW_Z_INDEX, background: 'rgba(31,42,58,.48)' }}
    />
  );
};
