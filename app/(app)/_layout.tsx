import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/src/context/AuthContext';
import { COLORS } from '@/src/theme';
import { View, Text, StyleSheet } from 'react-native';
import { MOCK_NOTIFICATIONS } from '@/src/data/mockData';

function TabIcon({ name, color, size }: { name: any; color: string; size: number }) {
  return <Ionicons name={name} size={size} color={color} />;
}

function NotifIcon({ color, size }: { color: string; size: number }) {
  const { user } = useAuth();
  const unread = user
    ? (MOCK_NOTIFICATIONS[user.id] ?? []).filter((n) => !n.read_at).length
    : 0;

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
  const isFinance        = user?.role === 'Finance Office';
  const isProcurement    = user?.role === 'Procurement Office';
  const isChancellor     = user?.role === 'Chancellor';
  const isViceChancellor = user?.role === 'Vice Chancellor';
  const isAccounting     = user?.role === 'Accounting Office';
  const isBac            = user?.role === 'BAC';

  const showProposals  = isOfficeHead || isFinance || isChancellor || isViceChancellor;
  const showRequests   = isOfficeHead || isFinance || isProcurement;
  const showMarket     = isOfficeHead;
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
        name="proposals"
        options={{
          title: 'Proposals',
          tabBarIcon: ({ color, size }) => <TabIcon name="document-text-outline" color={color} size={size} />,
          tabBarItemStyle: showProposals ? undefined : { display: 'none' },
        }}
      />
      <Tabs.Screen
        name="market-scoping"
        options={{
          title: 'Market',
          tabBarIcon: ({ color, size }) => <TabIcon name="search-outline" color={color} size={size} />,
          tabBarItemStyle: showMarket ? undefined : { display: 'none' },
        }}
      />
      <Tabs.Screen
        name="requests"
        options={{
          title: 'Requests',
          tabBarIcon: ({ color, size }) => <TabIcon name="cart-outline" color={color} size={size} />,
          tabBarItemStyle: showRequests ? undefined : { display: 'none' },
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
        name="reports"
        options={{
          title: 'Reports',
          tabBarIcon: ({ color, size }) => <TabIcon name="bar-chart-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ color, size }) => <NotifIcon color={color} size={size} />,
        }}
      />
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
