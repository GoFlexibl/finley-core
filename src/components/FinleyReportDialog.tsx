import React, { useEffect } from 'react';
import { Box, Button, Paper, Typography } from '@mui/material';
import { CloseFullscreen } from '@mui/icons-material';
import { FinleyTable, type FinleyCard } from './FinleyDataRender';
import type { FinleyTableData } from '../types';

/**
 * The large view: a table answer across the window, read a page at a time,
 * beside the app's own Finley side panel so the user keeps refining the same
 * report there.
 *
 * Not a modal. The side panel is not moved into it (remounting the panel would
 * reset what it keeps in its own state: a page's context, an admin's teach
 * mode), and a modal would hide the panel from screen readers and fight it for
 * focus. So the view is a fixed card left of the panel (`besidePanelWidth`), over
 * a dimmed page that closes it on a click; Escape closes it too. It sits above
 * the app's navigation drawer (z-index 1200) and never overlaps the panel.
 *
 * The app chooses `card`, normally the latest table answer in the conversation
 * (latestTableAnswer), so a refinement asked in the panel replaces the table here.
 * Apps whose panel collapses on an outside click should ignore clicks inside
 * REPORT_VIEW_CLASS.
 */
export interface FinleyReportViewProps {
  /** The table answer to show; null until the conversation has one. */
  card: FinleyCard | null;
  /** Finley's message for that answer (its period, who it counts, notes). */
  message?: string;
  enableSort?: boolean;
  /** Back to the side panel alone. */
  onClose?: () => void;
}

export const FinleyReportView: React.FC<FinleyReportViewProps> = ({ card, message, enableSort = false, onClose }) => {
  const table = card && card.responseType === 'table' && card.data ? (card.data as FinleyTableData) : null;
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, p: 3, gap: 1.5, boxSizing: 'border-box' }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
        <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 900, flex: 1 }}>
          {message ?? ''}
        </Typography>
        {onClose ? (
          <Button
            size="small"
            startIcon={<CloseFullscreen sx={{ fontSize: 14 }} />}
            onClick={onClose}
            sx={{ textTransform: 'none', color: 'text.secondary', fontSize: 12, flexShrink: 0 }}
          >
            Back to side panel
          </Button>
        ) : null}
      </Box>
      <Box sx={{ flex: 1, minHeight: 0 }}>
        {table ? (
          <FinleyTable data={table} enableSort={enableSort} full />
        ) : (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Ask Finley for a table, and it shows here in full.
          </Typography>
        )}
      </Box>
    </Box>
  );
};

/** Above the app's navigation drawer and side panel (MUI drawers: 1200), below
 * menus and popovers (1300). It never overlaps the side panel. */
export const REPORT_VIEW_Z_INDEX = 1250;
/** On the view and the dimmed page behind it, for an app's outside-click checks. */
export const REPORT_VIEW_CLASS = 'finley-report-view';

export interface FinleyReportDialogProps extends Omit<FinleyReportViewProps, 'onClose'> {
  open: boolean;
  /** Back to the side panel alone (the button above the table, Escape, or a click on the dimmed page). */
  onClose: () => void;
  /** The width of the app's side panel, fixed to the right edge, left free beside the view. */
  besidePanelWidth?: number;
}

const GUTTER = 24;

export const FinleyReportDialog: React.FC<FinleyReportDialogProps> = ({
  open,
  onClose,
  besidePanelWidth = 0,
  ...view
}) => {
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
    <>
      <Box
        className={REPORT_VIEW_CLASS}
        onClick={onClose}
        aria-hidden
        sx={{
          position: 'fixed',
          top: 0,
          bottom: 0,
          left: 0,
          right: `${besidePanelWidth}px`,
          zIndex: REPORT_VIEW_Z_INDEX,
          background: 'rgba(31,42,58,.48)',
        }}
      />
      <Paper
        className={REPORT_VIEW_CLASS}
        role="dialog"
        aria-modal={false}
        aria-label="Finley report"
        elevation={8}
        sx={{
          position: 'fixed',
          top: GUTTER,
          bottom: GUTTER,
          left: GUTTER,
          right: `${besidePanelWidth + GUTTER}px`,
          zIndex: REPORT_VIEW_Z_INDEX,
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        <FinleyReportView {...view} onClose={onClose} />
      </Paper>
    </>
  );
};
