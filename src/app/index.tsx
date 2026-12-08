import { useAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { Link, Redirect, useRouter } from "expo-router";
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { brand } from "../brand";

const c = brand.colors;
const pillars = [
  { icon: "location-outline", title: "Location", detail: "Find a stay near your everyday." },
  { icon: "list-outline", title: "Clarity", detail: "Explore rent, food and amenities." },
  { icon: "heart-outline", title: "Shortlist", detail: "Keep your favourite places together." },
] as const;

export default function WelcomeScreen() {
  const { isSignedIn, isLoaded } = useAuth();
  const router = useRouter();

  if (!isLoaded) {
    return <View style={styles.loading}><ActivityIndicator size="large" color={c.forest} /></View>;
  }
  if (isSignedIn) return <Redirect href="/(root)/(tabs)" />;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          <Image source={require("../../assets/images/habirove-icon.png")} style={styles.logo} accessibilityLabel="Habirove logo" />
          <Text style={styles.wordmark}>{brand.name}</Text>
        </View>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>A BETTER WAY TO LIVE</Text>
          <Text accessibilityRole="header" style={styles.headline}>{brand.headline}</Text>
          <Text style={styles.lede}>Discover PGs and shared stays with the details that matter to you.</Text>
          <Text style={styles.location}>Starting in Delhi · India</Text>
        </View>
        <View style={styles.pillars}>
          {pillars.map(p => (
            <View key={p.title} style={styles.pillar}>
              <View style={styles.icon}><Ionicons name={p.icon} size={21} color={c.forest} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.pillarTitle}>{p.title}</Text>
                <Text style={styles.pillarDetail}>{p.detail}</Text>
              </View>
            </View>
          ))}
        </View>
        <View style={styles.actions}>
          <TouchableOpacity accessibilityRole="button" onPress={() => router.push("/(root)/(tabs)")} style={styles.primary}>
            <Text style={styles.primaryText}>Explore PGs</Text>
            <Ionicons name="arrow-forward" size={20} color={c.white} />
          </TouchableOpacity>
          <Link href="/sign-up" asChild>
            <TouchableOpacity accessibilityRole="button" style={styles.secondary}><Text style={styles.secondaryText}>Create an account</Text></TouchableOpacity>
          </Link>
          <View style={styles.signIn}>
            <Text style={styles.detail}>Already have an account? </Text>
            <Link href="/sign-in" style={styles.link}>Sign in</Link>
          </View>
          <Text style={styles.legal}>By using Habirove, you agree to our <Link href="/terms-of-use" style={styles.link}>Terms of Use</Link> and <Link href="/privacy-policy" style={styles.link}>Privacy Policy</Link>.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.paper },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: c.paper },
  page: { flexGrow: 1, width: "100%", maxWidth: 540, alignSelf: "center", padding: 24, gap: 22 },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  logo: { width: 46, height: 46, borderRadius: 13 },
  wordmark: { fontSize: 25, fontWeight: "800", letterSpacing: -1, color: c.forest },
  hero: { padding: 26, backgroundColor: c.forest, borderRadius: brand.radius.card, gap: 14 },
  eyebrow: { color: c.lightGold, fontSize: 11, letterSpacing: 2, fontWeight: "700" },
  headline: { color: c.white, fontSize: 36, lineHeight: 43, fontWeight: "700", letterSpacing: -1.5 },
  lede: { color: c.ivory, fontSize: 15, lineHeight: 23 },
  location: { color: c.lightGold, fontSize: 12, fontWeight: "600", marginTop: 4 },
  pillars: { gap: 12 },
  pillar: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 4 },
  icon: { width: 42, height: 42, borderRadius: 14, backgroundColor: c.ivory, alignItems: "center", justifyContent: "center" },
  pillarTitle: { fontSize: 15, fontWeight: "700", color: c.ink },
  pillarDetail: { fontSize: 13, lineHeight: 19, color: c.muted, marginTop: 2 },
  actions: { marginTop: "auto", gap: 12 },
  primary: { backgroundColor: c.forest, borderRadius: brand.radius.button, padding: 17, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 10 },
  primaryText: { color: c.white, fontSize: 16, fontWeight: "700" },
  secondary: { borderWidth: 1, borderColor: c.forest, borderRadius: brand.radius.button, padding: 15, alignItems: "center" },
  secondaryText: { color: c.forest, fontSize: 15, fontWeight: "700" },
  signIn: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center", minHeight: 30 },
  detail: { color: c.muted, fontSize: 13 },
  link: { color: c.forest, fontWeight: "700", textDecorationLine: "underline" },
  legal: { color: c.muted, fontSize: 12, lineHeight: 19, textAlign: "center" },
});
