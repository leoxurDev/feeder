import { dashboardWidget } from '@/widgets/NourishDashboard.android';
import { diaperWidget } from '@/widgets/NourishDiapers.android';
import { feedWidget } from '@/widgets/NourishFeed.android';
import { vaccineWidget } from '@/widgets/NourishVaccines.android';
import type { AllWidgetSnapshots } from '@/widgets/widget-types';

export function syncNativeWidgets(snapshots: AllWidgetSnapshots): void {
  try {
    dashboardWidget.updateSnapshot(snapshots.dashboard);
    feedWidget.updateSnapshot(snapshots.feed);
    diaperWidget.updateSnapshot(snapshots.diapers);
    vaccineWidget.updateSnapshot(snapshots.vaccines);
  } catch {
    // Ignore silently if native widget bridge is unavailable
  }
}

export function reloadNativeWidgets(): void {
  try {
    dashboardWidget.reload();
    feedWidget.reload();
    diaperWidget.reload();
    vaccineWidget.reload();
  } catch {
    // Ignore silently if native widget bridge is unavailable
  }
}
