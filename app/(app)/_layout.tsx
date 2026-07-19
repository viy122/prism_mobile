import { useState, useEffect } from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View, Text, StyleSheet } from 'react-native';
import { useAuth } from '@/src/context/AuthContext';
import { API_BASE_URL } from '@/src/config/api';
import { COLORS } from '@/src/theme';

function TabIcon({ name, color, size }: { name: any; color: string; size: number }) {
  return <Ionicons name={name} size={size} color={color} />;
}

function NotifIcon({ color, size }: { color: string; size: number }) {
  const { token } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!token) return;
    let active = true;

    const fetchCount = async () => {
      try {
        const res  = await fetch(`${API_BASE_URL}/notifications/unread-count`, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        });
        const data = await res.json();
        if (active && res.ok) setUnread(data.unread ?? 0);
      } catch {}
    };

    fetchCount();
    const interval = setInterval(fetchCount, 60000);
    return () => { active = false; clearInterval(interval); };
  }, [token]);

  return (
    <View>
      <Ionicons name="notifications-outline" size={size} color={color} />
      {unread > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text>
        </View>
      )}
    </View>
  );
}

export default function AppLayout() {
  const { user } = useAuth();
  const isOfficeHead     = user?.role === 'Office Head / Dean';
  const isViceChancellor = user?.role === 'Vice Chancellor';
  const isAccounting     = user?.role === 'Accounting Office';
  const isChancellor     = user?.role === 'Chancellor';
  const isBac            = user?.role === 'BAC';

  const showSignatures = isOfficeHead || isViceChancellor || isAccounting || isChancellor || isBac;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
          paddingTop: 4,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <TabIcon name="home-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="signatures"
        options={{
          title: 'Signatures',
          tabBarIcon: ({ color, size }) => <TabIcon name="create-outline" color={color} size={size} />,
          tabBarItemStyle: showSignatures ? undefined : { display: 'none' },
        }}
      />
      <Tabs.Screen
        name="track"
        options={{
          title: 'Track',
          tabBarIcon: ({ color, size }) => <TabIcon name="pulse-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ color, size }) => <NotifIcon color={color} size={size} />,
        }}
      />

      {/* Hidden routes — removed from tab bar but files preserved */}
      <Tabs.Screen name="proposals"     options={{ href: null }} />
      <Tabs.Screen name="market-scoping" options={{ href: null }} />
      <Tabs.Screen name="requests"      options={{ href: null }} />
      <Tabs.Screen name="reports"       options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -4,
    right: -6,
    backgroundColor: COLORS.danger,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
  },
});
