import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Button, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
import { api, setAuthToken, Role } from '../api';
import { fetchMapQuestKey } from '../config';
import { WebView } from 'react-native-webview';
import type { Session } from '../AppNavigator';

export function AuthForm({ onSigned }: { onSigned: (s: Session) => void }) {
  const [role, setRole] = useState<Role>('user');
  const [phone, setPhone] = useState('9000010001');
  const [password, setPassword] = useState('password');
  const [name, setName] = useState('Alice');
  const [vehicleNumber, setVehicleNumber] = useState('KA01AB1234');
  const [vehicleType, setVehicleType] = useState('car');
  const [mode, setMode] = useState<'login' | 'signup'>('login');

  const submit = async () => {
    if (mode === 'login') {
      const { data } = await api.post('/auth/login', { role, phone, password });
      setAuthToken(data.token);
      onSigned(data);
    } else {
      const { data } = await api.post('/auth/signup', { role, name, phone, password, vehicleNumber, vehicleType });
      setAuthToken(data.token);
      onSigned(data);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ridersone</Text>
      <View style={styles.row}>
        <Button title={role === 'user' ? 'User ✓' : 'User'} onPress={() => setRole('user')} />
        <View style={{ width: 16 }} />
        <Button title={role === 'driver' ? 'Driver ✓' : 'Driver'} onPress={() => setRole('driver')} />
      </View>
      {mode === 'signup' && (
        <TextInput placeholder="Name" value={name} onChangeText={setName} style={styles.input} />
      )}
      <TextInput placeholder="Phone" value={phone} onChangeText={setPhone} style={styles.input} />
      <TextInput placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} style={styles.input} />
      {role === 'driver' && mode === 'signup' && (
        <>
          <TextInput placeholder="Vehicle Number" value={vehicleNumber} onChangeText={setVehicleNumber} style={styles.input} />
          <TextInput placeholder="Vehicle Type (bike,auto,car,car_ac,sedan,car_xl)" value={vehicleType} onChangeText={setVehicleType} style={styles.input} />
        </>
      )}
      <View style={styles.row}>
        <Button title={mode === 'login' ? 'Login' : 'Sign up'} onPress={submit} />
        <View style={{ width: 16 }} />
        <Button title={mode === 'login' ? 'Go to Sign up' : 'Go to Login'} onPress={() => setMode(mode === 'login' ? 'signup' : 'login')} />
      </View>
    </View>
  );
}

export function UsersHome({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const [screen, setScreen] = useState<'home' | 'booking' | 'ride' | 'thankyou'>('home');
  const [rideNumber, setRideNumber] = useState<string | null>(null);

  if (screen === 'booking') return (
    <UserBooking onBack={() => setScreen('home')} onBooked={(rn) => { setRideNumber(rn); setScreen('ride'); }} session={session!} />
  );
  if (screen === 'ride' && rideNumber) return (
    <UserRide rideNumber={rideNumber} onDone={() => { setScreen('thankyou'); }} />
  );
  if (screen === 'thankyou') return (
    <View style={styles.container}><Text>Thank you! Ride completed.</Text><Button title="Back to Home" onPress={() => setScreen('home')} /></View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome, {session?.profile?.name}</Text>
      <Button title="Book a new ride" onPress={() => setScreen('booking')} />
      <View style={{ height: 16 }} />
      <Button title="Logout" onPress={onLogout} />
    </View>
  );
}

export function UserBooking({ onBack, onBooked, session }: { onBack: () => void; onBooked: (rideNumber: string) => void; session: Session }) {
  const [pickup, setPickup] = useState<{ lat: number; lng: number; address?: string } | null>(null);
  const [drop, setDrop] = useState<{ lat: number; lng: number; address?: string } | null>(null);
  const [query, setQuery] = useState('MG Road, Bengaluru');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [vehicleType, setVehicleType] = useState('car');
  const [provider, setProvider] = useState<'uber' | 'ola'>('uber');
  const [mapKey, setMapKey] = useState<string | null>(null);

  useEffect(() => {
    fetchMapQuestKey().then(setMapKey);
  }, []);

  const search = async (text: string) => {
    setQuery(text);
    if (!text) return setSuggestions([]);
    const url = `/maps/autosuggest?q=${encodeURIComponent(text)}`;
    const { data } = await api.get(url);
    setSuggestions(data?.results || data?.features || []);
  };

  const requestQuotes = async () => {
    if (!pickup || !drop) return;
    const { data } = await api.post('/users/quotes', { userPhone: session?.profile?.phone, pickup, drop });
    setQuotes(data.quotes || []);
  };

  const book = async () => {
    if (!pickup || !drop) return;
    const { data } = await api.post('/users/book', {
      userId: session?.profile?._id,
      userPhone: session?.profile?.phone,
      pickup,
      drop,
      provider,
      vehicleType,
    });
    onBooked(data.rideNumber);
  };

  const staticMapUrl = () => {
    if (!mapKey || !pickup) return undefined;
    const center = `${pickup.lat},${pickup.lng}`;
    return `https://www.mapquestapi.com/staticmap/v5/map?key=${mapKey}&center=${center}&size=600,300&zoom=14&locations=${pickup.lat},${pickup.lng}|flag-start||${drop?.lat || ''},${drop?.lng || ''}|flag-end`;
  };

  return (
    <View style={styles.container}>
      <Button title="Back" onPress={onBack} />
      <Text style={styles.subtitle}>Pickup</Text>
      <TextInput placeholder="Enter pickup or use GPS" value={query} onChangeText={search} style={styles.input} />
      <FlatList data={suggestions} keyExtractor={(item, idx) => String(idx)} renderItem={({ item }) => (
        <TouchableOpacity onPress={() => { const [lng, lat] = item.place?.geometry?.coordinates || item.geometry?.coordinates || [77.5946, 12.9716]; setPickup({ lat, lng, address: item.name || item.place?.properties?.name }); setSuggestions([]); }}>
          <Text style={styles.item}>{item.name || item.place?.properties?.name}</Text>
        </TouchableOpacity>
      )} />
      <Text style={styles.subtitle}>Drop</Text>
      <TextInput placeholder="Enter drop" onChangeText={async (t) => { setQuery(t); await search(t); }} style={styles.input} />
      <FlatList data={suggestions} keyExtractor={(item, idx) => `d-${idx}`} renderItem={({ item }) => (
        <TouchableOpacity onPress={() => { const [lng, lat] = item.place?.geometry?.coordinates || item.geometry?.coordinates || [77.6, 12.972]; setDrop({ lat, lng, address: item.name || item.place?.properties?.name }); setSuggestions([]); }}>
          <Text style={styles.item}>{item.name || item.place?.properties?.name}</Text>
        </TouchableOpacity>
      )} />
      <View style={styles.row}>
        <TextInput placeholder="Vehicle Type" value={vehicleType} onChangeText={setVehicleType} style={[styles.input, { flex: 1 }]} />
        <View style={{ width: 8 }} />
        <TextInput placeholder="Provider (uber/ola)" value={provider} onChangeText={(t)=>setProvider(t==='ola'?'ola':'uber')} style={[styles.input, { flex: 1 }]} />
      </View>
      <Button title="Get Quotes" onPress={requestQuotes} />
      <FlatList data={quotes} keyExtractor={(_, i) => String(i)} renderItem={({ item }) => (
        <View style={styles.card}><Text>{item.provider} - {item.vehicleType} - ₹{item.price} - ETA {item.etaMinutes}m</Text></View>
      )} />
      {staticMapUrl() && (
        <View style={{ height: 300, marginVertical: 8 }}>
          <WebView source={{ uri: staticMapUrl()! }} />
        </View>
      )}
      <Button title="Book Ride" onPress={book} />
    </View>
  );
}

export function UserRide({ rideNumber, onDone }: { rideNumber: string; onDone: () => void }) {
  const [info, setInfo] = useState<any>(null);
  useEffect(() => {
    const t = setInterval(async () => {
      const { data } = await api.get(`/users/ride/${rideNumber}`);
      setInfo(data);
    }, 3000);
    return () => clearInterval(t);
  }, [rideNumber]);

  const cancel = async () => {
    try {
      await api.post('/users/cancel', { rideNumber });
    } catch (e) {
      await api.post('/users/raise-cancellation', { rideNumber });
    }
  };

  const finalize = async () => {
    await api.post('/users/finalize', { rideNumber });
    onDone();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ride {rideNumber}</Text>
      {info?.ride?.otpCode && <Text>OTP: {info.ride.otpCode}</Text>}
      <Text>Status: {info?.ride?.status}</Text>
      {info?.driver && (
        <Text>Driver: {info.driver.name} - {info.driver.vehicleNumber}</Text>
      )}
      <View style={styles.row}>
        <Button title="Cancel" onPress={cancel} />
        <View style={{ width: 8 }} />
        <Button title="Finalize" onPress={finalize} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  subtitle: { fontSize: 16, fontWeight: '600', marginTop: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, padding: 8, marginVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', marginVertical: 6 },
  item: { padding: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
  card: { padding: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, marginVertical: 6 },
});
