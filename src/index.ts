// @goflexibl/finley-core — single source of truth for Finley, consumed by both
// the admin portal (ui-admin-portal) and the partner app (ui-app-new).

// Version (shown in each app's Finley header so you can see which build is live)
export { FINLEY_CORE_VERSION } from './version';

// Metric vocabulary - generated from the pipeline's src/shared/metrics/registry.py.
// Both UIs hardcode user-visible strings inline, which is how one number ended up
// labelled "Effective Rate", "Eff. rate" and "ER" on three different screens.
// Render METRIC_LABEL[id] instead of writing the string again.
export type { MetricDefinition, MetricQuantity, MetricVisibility } from './metrics';
export {
  METRICS,
  METRIC_LABEL,
  AMBIGUOUS_METRIC_NAMES,
  resolveMetric,
  metricAmbiguity,
} from './metrics';

// The interchange story panel: what the story takes, and the levers the money
// comes from. Drawn by the partner app's feed and by the admin portal's
// preview of it, which has to be the same markup or the preview is not a
// preview.
export { StoryWorkBlock, StoryPlanList, accountsText, merchantsText, reachText, barWidth } from './components/StoryWork';

/* The feed card itself: what a partner reads, and what an admin approves
   before they read it. One of it, so a preview cannot lie. */
export {
  StoryCard,
  StoryEvidence,
  StoryPrograms,
  StoryTermText,
  splitEvidence,
  storyPrograms,
  storyTone,
  storyKindWord,
  PARTNER_KEEPS_LABEL,
  MERCHANTS_KEEP_LABEL,
  PROGRAMS_SHOWN,
} from './components/StoryCard';
export type {
  StoryCardProps,
  StoryCardTokens,
  StoryEvidenceRow,
  StoryEvidenceSplit,
  StoryProgramRow,
  StoryTerm,
} from './components/StoryCard';
export type { PlanDependency, StoryLever, StoryKeeps, StoryPlanStep, StoryPlanTokens, StoryWorkTokens } from './components/StoryWork';

// The chevron that opens something below it. Shared so neither app writes a
// third hand-rolled one, and so the story task block and the partner app's own
// disclosures look like the same control.
export { Disclosure, Chevron } from './components/Disclosure';
export type { DisclosureTokens } from './components/Disclosure';

// Types
export type {
  FinleyResponseType,
  FinleyKpiData,
  FinleyTableData,
  FinleyChartSeries,
  FinleyCartesianChartData,
  FinleyPieSlice,
  FinleyPieChartData,
  FinleyData,
  TalkToDataQueryResponse,
  CatalogColumn,
  CatalogTable,
  CatalogKpi,
  DataCatalog,
  FinleyPageContextPayload,
  FeedbackTopicCategory,
  FeedbackRequest,
  FeedbackResponse,
  ImproveTarget,
  ImprovePlanItem,
  ImproveTest,
  ImproveResult,
  ImproveContext,
  FinleyHttpResponse,
  FinleyHttpClient,
} from './types';

// Value formatters
export {
  isFiniteNumber,
  formatCompact,
  isYearColumn,
  isPctColumn,
  isIdColumn,
  asNumber,
  formatCell,
  formatKpiValue,
  prettyLabel,
} from './format';

// Page-context registry
export {
  setFinleyPageContext,
  getFinleyPageContext,
  clearFinleyPageContext,
  resolveModuleFromPath,
  resolveCurrentModule,
} from './context';
export type { FinleyTool, FinleyPageContext } from './context';

// Talk-to-Your-Data client factory
export { createTalkToDataClient } from './client';
export type { CreateTalkToDataClientOptions, TalkToDataClient } from './client';

// Teach Finley client factory (VeriFley improve-mode: train -> draft -> save)
export { createTeachClient } from './client';
export type { CreateTeachClientOptions, TeachClient } from './client';

// Utilities
export { buildFollowUps } from './utils/followUps';
export {
  extractYearFromText,
  isAffirmation,
  isListIntent,
  isPaymentMethodQuery,
  cleanMarkdown,
  latestTableAnswer,
} from './utils/chatHelpers';
export {
  detectFvStatusIntent,
  detectFvBreakdownIntent,
  detectFvSummaryIntent,
  buildFeeContext,
} from './utils/feeVerificationHelpers';

// Rendering
export { FinleyDataRender, FinleyTable, FULL_PAGE_ROWS } from './components/FinleyDataRender';
export type { FinleyDataRenderProps, FinleyCard, FinleyTableProps } from './components/FinleyDataRender';
export { FinleyReportDialog, FinleyReportView, REPORT_VIEW_Z_INDEX, REPORT_VIEW_CLASS } from './components/FinleyReportDialog';
export type { FinleyReportDialogProps, FinleyReportViewProps } from './components/FinleyReportDialog';
export { DEFAULT_CHART_THEME, resolveChartTheme } from './components/chartTheme';
export type { FinleyChartTheme } from './components/chartTheme';

// Designed-card framework — one block renderer + domain builders, shared by
// the admin portal and the partner app. See finleySkin for the scoped CSS.
export { FinleyBlocks, planBlocks, summaryBlocks, breakdownBlocks, reconBlocks } from './components/finleyBlocks';
export type { Block } from './components/finleyBlocks';

// Scoped CSS design system (.fly-skin) — inject via a <style> tag in the panel root.
export { FINLEY_SKIN } from './finleySkin';
