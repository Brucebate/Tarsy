/**
 * Layout and spacing scale from src/tarsy_design_system.md.
 */
export const spacing = {
  gutterXs: 4,
  gutterSm: 8,
  gutterMd: 16,
  gutterLg: 24,
  gutterXl: 32,
  section: 40,
  pageMargin: 24,
} as const;

export const layout = {
  railExpandedWidth: 256,
  railCollapsedWidth: 72,
  contextPanelWidth: 340,
  maxContentWidth: 1024,
  mobileBreakpoint: 768,
} as const;

export type SpacingName = keyof typeof spacing;
