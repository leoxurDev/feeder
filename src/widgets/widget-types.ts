export type DashboardWidgetProps = {
  babyName: string;
  ageLabel: string;
  nextFeedLabel: string;
  recommendedSide: string;
  feedsToday: number;
  volumeLabel: string;
  wetDiapers: number;
  dirtyDiapers: number;
  diaperEnabled: boolean;
  momWater: number;
  vaccineBadge: string;
  vaccineLine: string;
  vaccineUrgent: boolean;
  vaccineEnabled: boolean;
  timerActive: boolean;
  updatedAtLabel: string;
};

export type FeedWidgetProps = {
  babyName: string;
  statusLabel: string;
  subLabel: string;
  sideLabel: string;
  feedsToday: number;
  timerRunning: boolean;
};

export type DiaperWidgetProps = {
  wetCount: number;
  dirtyCount: number;
  momWater: number;
  vitD3Done: boolean;
  diaperEnabled: boolean;
};

export type VaccineWidgetProps = {
  babyName: string;
  badgeLabel: string;
  title: string;
  dueDateLabel: string;
  progressLabel: string;
  importanceLine: string;
  isOverdue: boolean;
  isDueSoon: boolean;
};

export type AllWidgetSnapshots = {
  dashboard: DashboardWidgetProps;
  feed: FeedWidgetProps;
  diapers: DiaperWidgetProps;
  vaccines: VaccineWidgetProps;
};
