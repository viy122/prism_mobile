import { Stack } from 'expo-router';

export default function SignaturesLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="document" />
      <Stack.Screen name="sign" />
    </Stack>
  );
}
