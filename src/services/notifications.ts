import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const FEED_REMINDER_ID_PREFIX = 'poshan-feed-reminder';
const VIT_D3_REMINDER_ID = 'poshan-vit-d3-reminder';
const ONGOING_NURSING_ID = 'poshan-ongoing-nursing';
const NURSING_CHANNEL_ID = 'nursing-timer';

if (Platform.OS !== 'web') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        const isTimer = notification.request.identifier === ONGOING_NURSING_ID;
        return {
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: !isTimer,
          shouldSetBadge: false,
        };
      },
    });
  } catch {
    // Ignore handler errors in unsupported runtimes
  }
}

export async function showOngoingNursingNotification(
  side: 'left' | 'right',
  sessionStartedAtMs: number
): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (!existing.granted) return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(NURSING_CHANNEL_ID, {
        name: 'Active Nursing Timer',
        importance: Notifications.AndroidImportance.LOW,
        sound: null,
        enableVibrate: false,
        showBadge: false,
      });
    }

    const startTime = new Date(sessionStartedAtMs).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
    const sideLabel = side === 'left' ? 'Left' : 'Right';

    await Notifications.scheduleNotificationAsync({
      identifier: ONGOING_NURSING_ID,
      content: {
        title: `Nursing timer running · ${sideLabel} side`,
        body: `Started at ${startTime}. Tap to return, switch side, or finish & save.`,
        sticky: true,
        autoDismiss: false,
        sound: false,
        priority: Notifications.AndroidNotificationPriority.LOW,
        ...(Platform.OS === 'android' ? { channelId: NURSING_CHANNEL_ID } : {}),
      },
      trigger: null,
    });
  } catch {
    // Ignore notification display failures so timer always keeps running
  }
}

export async function dismissOngoingNursingNotification(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.dismissNotificationAsync(ONGOING_NURSING_ID);
  } catch {
    // Ignore if already dismissed
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(ONGOING_NURSING_ID);
  } catch {
    // Ignore if not scheduled
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return req.granted;
  } catch {
    return false;
  }
}

export async function scheduleNextFeedReminder(
  minutesFromNow: number,
  babyName: string
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await cancelFeedReminders();
    const seconds = Math.max(60, Math.round(minutesFromNow * 60));
    await Notifications.scheduleNotificationAsync({
      identifier: FEED_REMINDER_ID_PREFIX,
      content: {
        title: `Time to check ${babyName}'s cues`,
        body: 'Watch for early hunger cues like rooting or lip smacking.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        repeats: false,
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelFeedReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(FEED_REMINDER_ID_PREFIX);
  } catch {
    // Ignore if none existed
  }
}

export async function scheduleDailyVitD3Reminder(
  hour: number,
  minute: number,
  babyName: string
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await cancelVitD3Reminder();
    await Notifications.scheduleNotificationAsync({
      identifier: VIT_D3_REMINDER_ID,
      content: {
        title: `Vitamin D3 reminder for ${babyName}`,
        body: 'Gentle reminder to give daily Vitamin D3 drops as advised by your pediatrician.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelVitD3Reminder(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(VIT_D3_REMINDER_ID);
  } catch {
    // Ignore if none existed
  }
}

const VACCINE_REMINDER_ID = 'poshan-vaccine-reminder';

export async function scheduleVaccineDueReminder(
  vaccineName: string,
  dueDateIso: string,
  babyName: string
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await cancelVaccineDueReminder();
    const dueMs = new Date(`${dueDateIso}T09:00:00`).getTime();
    const remindMs = dueMs - 3 * 24 * 60 * 60 * 1000;
    const targetMs = remindMs > Date.now() + 60_000 ? remindMs : dueMs;
    const seconds = Math.max(60, Math.round((targetMs - Date.now()) / 1000));
    if (!Number.isFinite(seconds) || seconds <= 0) return false;
    await Notifications.scheduleNotificationAsync({
      identifier: VACCINE_REMINDER_ID,
      content: {
        title: `Upcoming vaccine for ${babyName}`,
        body: `${vaccineName} is due around ${dueDateIso}. Confirm appointment with your pediatrician.`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        repeats: false,
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelVaccineDueReminder(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(VACCINE_REMINDER_ID);
  } catch {
    // Ignore if none existed
  }
}
