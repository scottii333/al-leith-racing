import { Stack } from 'expo-router';

// The phone's page sheet: it slides up over the post and is swiped down to close. (A half-height
// "form sheet" pushed its list up out of view, so it is not used here.)
const POST_SHEET = { presentation: 'modal' as const };

// Each of the five tabs keeps its own history and starts on its own page.
export const unstable_settings = {
  home: { anchor: 'home' },
  races: { anchor: 'races' },
  trainers: { anchor: 'trainers' },
  horses: { anchor: 'horses' },
  account: { anchor: 'account' },
};

/**
 * One stack for each of Home, Races, Trainers, Horses and Account, so a horse, a race or a profile
 * opens inside the tab and the tab bar stays. Every page draws its own header.
 */
export default function MembersTabStack({ segment }: { segment: string }) {
  const screen = /\((.*)\)/.exec(segment)?.[1] ?? 'home';
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name={screen} />
      {/* After a language reload, Back from Language puts Settings in its place: it slides in as going back. */}
      <Stack.Screen name="settings" options={{ animationTypeForReplace: 'pop' }} />
      {/* Edit profile and New update slide up and cover the page, like the phone's own forms. */}
      <Stack.Screen name="edit-profile" options={{ presentation: 'modal' }} />
      <Stack.Screen name="new-post" options={{ presentation: 'modal' }} />
      <Stack.Screen name="edit-update/[key]" options={{ presentation: 'modal' }} />
      {/* The admin's forms slide up the same way. */}
      <Stack.Screen name="admin-invite" options={{ presentation: 'modal' }} />
      <Stack.Screen name="admin-name/[key]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="admin-content-trainer/[key]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="admin-content-trainer-new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="admin-content-trainers-order" options={{ presentation: 'modal' }} />
      <Stack.Screen name="admin-content-horse-new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="admin-content-horse/[key]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="admin-content-win-new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="admin-content-win/[key]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="admin-content-stable" options={{ presentation: 'modal' }} />
      {/* Comments and likes slide up as a sheet over the post, as on Instagram. */}
      <Stack.Screen name="comments/[key]" options={POST_SHEET} />
      <Stack.Screen name="likes/[key]" options={POST_SHEET} />
      <Stack.Screen name="seen/[key]" options={POST_SHEET} />
      {/* Report slides up over the update or the account it is about. */}
      <Stack.Screen name="report/[key]" options={POST_SHEET} />
    </Stack>
  );
}
