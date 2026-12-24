import { useAuth } from "@clerk/expo";
import { afterAuthPath } from "../../../lib/saveIntent";
import { Redirect, Stack, useGlobalSearchParams } from "expo-router";

export default function AuthLayout() {
  const { isSignedIn, isLoaded } = useAuth();

  const { returnRoom, returnSaved, returnMeals, mealPlan } = useGlobalSearchParams<{
    returnRoom?: string;
    returnSaved?: string | string[];
    returnMeals?: string | string[];
    mealPlan?: string | string[];
  }>();

  if (!isLoaded) return null;

  if (isSignedIn) return <Redirect href={afterAuthPath(returnRoom, returnSaved, returnMeals, mealPlan)} />;

  return <Stack screenOptions={{ headerShown: false }} />;
}