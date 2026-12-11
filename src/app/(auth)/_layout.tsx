import { useAuth } from "@clerk/expo";
import { afterAuthPath } from "../../../lib/saveIntent";
import { Redirect, Stack, useGlobalSearchParams } from "expo-router";

export default function AuthLayout() {
  const { isSignedIn, isLoaded } = useAuth();

  const { returnRoom } = useGlobalSearchParams<{ returnRoom?: string }>();

  if (!isLoaded) return null;

  if (isSignedIn) return <Redirect href={afterAuthPath(returnRoom)} />;

  return <Stack screenOptions={{ headerShown: false }} />;
}