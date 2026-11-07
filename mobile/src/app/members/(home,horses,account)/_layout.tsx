import { Stack } from 'expo-router';

// Each of the three tabs keeps its own history and starts on its own page.
export const unstable_settings = {
  home: { anchor: 'home' },
  horses: { anchor: 'horses' },
  account: { anchor: 'account' },
};

/**
 * One stack for each of Home, Horses and Account, so a horse, a profile or the Community opens
 * inside the tab and the tab bar stays. Every page draws its own header.
 */
export default function MembersTabStack({ segment }: { segment: string }) {
  const screen = /\((.*)\)/.exec(segment)?.[1] ?? 'home';
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name={screen} />
      {/* Edit profile slides up as a sheet, like the phone's own settings pages. */}
      <Stack.Screen name="edit-profile" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
