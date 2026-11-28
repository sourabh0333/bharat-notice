// THROWAWAY Phase 0 check: one local scheduled reminder, no Firebase configuration.
// Not application code. Do not carry into apps/mobile.
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const DELAY_SECONDS = 15;

export default function App() {
  const [status, setStatus] = useState('starting');

  useEffect(() => {
    (async () => {
      try {
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('phase0-reminders', {
            name: 'Phase 0 reminder check',
            importance: Notifications.AndroidImportance.DEFAULT,
          });
        }
        const perm = await Notifications.requestPermissionsAsync();
        if (!perm.granted) {
          setStatus('permission not granted');
          return;
        }
        await Notifications.cancelAllScheduledNotificationsAsync();
        const id = await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Phase 0 reminder check',
            body: 'Local reminder fired (throwaway test).',
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: DELAY_SECONDS,
            channelId: 'phase0-reminders',
          },
        });
        const scheduled = await Notifications.getAllScheduledNotificationsAsync();
        setStatus(`scheduled ${id} in ${DELAY_SECONDS}s; pending=${scheduled.length}`);
        console.log(`PHASE0_REMINDER scheduled id=${id} pending=${scheduled.length}`);
      } catch (e) {
        setStatus(`error: ${String(e)}`);
        console.log(`PHASE0_REMINDER error ${String(e)}`);
      }
    })();
  }, []);

  return (
    <View style={styles.container}>
      <Text>Phase 0 throwaway reminder check</Text>
      <Text>{status}</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
});
