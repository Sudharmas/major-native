import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Button, FlatList, StyleSheet } from 'react-native';
import type { Session } from '../AppNavigator';
import { api } from '../api';

export function DriversHome({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const [rides, setRides] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [otp, setOtp] = useState('');

  const load = async () => {
    const { data } = await api.get('/drivers/available');
    setRides(data.rides);
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  const accept = async (rideNumber: string) => {
    await api.post('/drivers/accept', { rideNumber });
    await load();
    setSelected({ rideNumber });
  };
  const start = async () => {
    if (!selected) return;
    await api.post('/drivers/start', { rideNumber: selected.rideNumber, otp });
    await load();
  };
  const complete = async () => {
    if (!selected) return;
    await api.post('/drivers/complete', { rideNumber: selected.rideNumber });
    await load();
    setSelected(null);
  };
  const cancel = async () => {
    if (!selected) return;
    await api.post('/drivers/cancel', { rideNumber: selected.rideNumber });
    await load();
    setSelected(null);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Driver {session?.profile?.name}</Text>
      <Button title="Logout" onPress={onLogout} />
      <FlatList data={rides} keyExtractor={(r) => r.rideNumber} renderItem={({ item }) => (
        <View style={styles.card}>
          <Text>{item.pickup?.address || `${item.pickup?.lat},${item.pickup?.lng}`} → {item.drop?.address || `${item.drop?.lat},${item.drop?.lng}`}</Text>
          <Text>₹{item.price} - {item.vehicleType}</Text>
          <Button title="Accept" onPress={() => accept(item.rideNumber)} />
        </View>
      )} />
      {selected && (
        <View style={styles.card}>
          <Text>Ride: {selected.rideNumber}</Text>
          <TextInput placeholder="Enter OTP" value={otp} onChangeText={setOtp} style={styles.input} />
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Button title="Start" onPress={start} />
            <View style={{ width: 8 }} />
            <Button title="Complete" onPress={complete} />
            <View style={{ width: 8 }} />
            <Button title="Cancel" onPress={cancel} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, padding: 8, marginVertical: 6 },
  card: { padding: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, marginVertical: 6 },
});
