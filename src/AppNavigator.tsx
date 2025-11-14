import React, { useEffect, useState } from 'react';
import { View, Text, Button, StyleSheet, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, setAuthToken, Role } from './api';
import { UsersHome } from './Users/Screens';
import { DriversHome } from './Drivers/Screens';

export type Session = { token: string; role: Role; profile: any } | null;

export default function AppNavigator() {
  const [session, setSession] = useState<Session>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem('session');
      if (saved) {
        const s = JSON.parse(saved);
        setSession(s);
        setAuthToken(s.token);
      }
      setLoading(false);
    })();
  }, []);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} />;

  if (!session) return <AuthScreen onSigned={(s) => { setSession(s); AsyncStorage.setItem('session', JSON.stringify(s)); }} />;

  if (session.role === 'user') return <UsersHome onLogout={() => { AsyncStorage.removeItem('session'); setSession(null); }} session={session} />;
  return <DriversHome onLogout={() => { AsyncStorage.removeItem('session'); setSession(null); }} session={session} />;
}

function AuthScreen({ onSigned }: { onSigned: (s: Session) => void }) {
  return <AuthForm onSigned={onSigned} />;
}

// Lazy import form to keep Users/Drivers code in their directories
import { AuthForm } from './Users/Screens';

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  subtitle: { fontSize: 16, fontWeight: '600', marginTop: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, padding: 8, marginVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', marginVertical: 6 },
  item: { padding: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
  card: { padding: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, marginVertical: 6 },
});
