import type { AllWidgetSnapshots } from '@/widgets/widget-types';

/** Web / fallback no-op — native home-screen widgets run on Android & iOS. */
export function syncNativeWidgets(_snapshots: AllWidgetSnapshots): void {}

export function reloadNativeWidgets(): void {}
