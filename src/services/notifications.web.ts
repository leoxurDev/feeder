/** Web no-op: local scheduled notifications are only enabled on iOS & Android. */
export async function requestNotificationPermission(): Promise<boolean> {
  return false;
}

export async function scheduleNextFeedReminder(
  _minutesFromNow: number,
  _babyName: string
): Promise<boolean> {
  return false;
}

export async function cancelFeedReminders(): Promise<void> {}

export async function scheduleDailyVitD3Reminder(
  _hour: number,
  _minute: number,
  _babyName: string
): Promise<boolean> {
  return false;
}

export async function cancelVitD3Reminder(): Promise<void> {}

export async function showOngoingNursingNotification(
  _side: 'left' | 'right',
  _sessionStartedAtMs: number
): Promise<void> {}

export async function dismissOngoingNursingNotification(): Promise<void> {}

export async function scheduleVaccineDueReminder(
  _vaccineName: string,
  _dueDateIso: string,
  _babyName: string
): Promise<boolean> {
  return false;
}

export async function cancelVaccineDueReminder(): Promise<void> {}
