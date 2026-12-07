import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Platform } from "react-native";

import { HapticTab } from "@/components/haptic-tab";
import { palette } from "@/components/cv/ui";

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === "web" ? 12 : Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: palette.clay,
        tabBarInactiveTintColor: palette.muted,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarLabelStyle: { fontFamily: "Tajawal_500Medium", fontSize: 11, marginTop: 1 },
        tabBarStyle: {
          paddingTop: 8,
          paddingBottom: bottomPadding,
          height: 57 + bottomPadding,
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
          borderTopWidth: 0.5,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "الرئيسية",
          tabBarIcon: ({ color, size }) => <Ionicons size={size} name="home-outline" color={typeof color === "number" ? palette.clay : color ?? palette.clay} />,
        }}
      />
      <Tabs.Screen
        name="resumes"
        options={{
          title: "سيرتي",
          tabBarIcon: ({ color, size }) => <Ionicons size={size} name="document-text-outline" color={typeof color === "number" ? palette.clay : color ?? palette.clay} />,
        }}
      />
    </Tabs>
  );
}
