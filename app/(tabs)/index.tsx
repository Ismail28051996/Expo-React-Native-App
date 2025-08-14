import axios from 'axios';
import * as Location from 'expo-location';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const API_KEY = '324809418bd6e5de3f287e81392e3079'; // <-- replace with your OpenWeatherMap API key
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

export default function App() {
  const [city, setCity] = useState('');
  const [queryCity, setQueryCity] = useState('');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getWeatherByLocation();
  }, []);

  async function getWeatherByLocation() {
    try {
      setLoading(true);

      // Location permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Location permission is required to fetch local weather.');
        setLoading(false);
        return;
      }

      // Get coordinates
      const loc = await Location.getCurrentPositionAsync({});
      const lat = loc.coords.latitude;
      const lon = loc.coords.longitude;

      // Reverse geocode to get city name
      const geocode = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
      let cityName = geocode[0]?.city || geocode[0]?.district || geocode[0]?.region;

      if (!cityName) {
        Alert.alert('Error', 'Unable to determine city name from location.');
        setLoading(false);
        return;
      }

      console.log("Detected city:", cityName);

      // Fetch weather by city name (instead of lat/lon to avoid Konkan Division issue)
      await fetchWeather({ cityName });

    } catch (err) {
      console.log('Location error', err);
      Alert.alert('Error', 'Unable to fetch location.');
      setLoading(false);
    }
  }


  async function fetchWeather({ cityName, lat, lon }) {
    try {
      setLoading(true);
      let url = BASE_URL + `?appid=${API_KEY}&units=metric`;
      if (cityName) {
        url += `&q=${encodeURIComponent(cityName)}`;
      } else if (lat && lon) {
        url += `&lat=${lat}&lon=${lon}`;
      } else {
        throw new Error('No location provided');
      }

      const res = await axios.get(url);
      const data = res.data;
      const mapped = {
        name: data.name,
        country: data.sys.country,
        temp: Math.round(data.main.temp),
        feels_like: Math.round(data.main.feels_like),
        humidity: data.main.humidity,
        description: data.weather[0].description,
        wind: data.wind.speed,
      };
      setWeather(mapped);
    } catch (err) {
      console.log('Fetch weather error', err?.response?.data ?? err.message);
      Alert.alert('Error', 'Could not fetch weather. Check city name or API key.');
      setWeather(null);
    } finally {
      setLoading(false);
    }
  }

  function onSearch() {
    const q = queryCity.trim();
    if (!q) return;
    Keyboard.dismiss();
    setCity(q);
    fetchWeather({ cityName: q });
    setQueryCity('');
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Weather App</Text>

      <View style={styles.searchRow}>
        <TextInput
          value={queryCity}
          onChangeText={setQueryCity}
          placeholder="Enter city name (e.g. Mumbai)"
          style={styles.input}
          onSubmitEditing={onSearch}
        />
        <TouchableOpacity style={styles.btn} onPress={onSearch}>
          <Text style={styles.btnText}>Search</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.locationBtn} onPress={getWeatherByLocation}>
        <Text style={styles.locationBtnText}>Use Current Location</Text>
      </TouchableOpacity>

      {loading && <ActivityIndicator size="large" style={{ marginTop: 24 }} />}

      {!loading && weather && (
        <View style={styles.card}>
          <Text style={styles.city}>{weather.name}, {weather.country}</Text>
          <Text style={styles.temp}>{weather.temp}°C</Text>
          <Text style={styles.desc}>{weather.description}</Text>
          <View style={styles.row}>
            <Text style={styles.small}>Feels: {weather.feels_like}°C</Text>
            <Text style={styles.small}>Humidity: {weather.humidity}%</Text>
            <Text style={styles.small}>Wind: {weather.wind} m/s</Text>
          </View>
        </View>
      )}

      {!loading && !weather && (
        <View style={{ marginTop: 32 }}>
          <Text style={{ color: '#555' }}>No weather data yet. Search city or use location.</Text>
        </View>
      )}

      <Text style={styles.footer}>Built with ❤️ using Expo & OpenWeatherMap</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    padding: 20, 
    backgroundColor: '#f5f7fb'
   },
  title: { 
    fontSize: 28, 
    fontWeight: '700', 
    marginTop: 8, 
    textAlign: 'center'
   },
  searchRow: { flexDirection: 'row', marginTop: 20 },
  input: { flex: 1, backgroundColor: '#fff', padding: 12, borderRadius: 8, marginRight: 8, borderWidth: 1, borderColor: '#e3e6ef' },
  btn: { backgroundColor: '#2b6ef6', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 8, justifyContent: 'center' },
  btnText: { color: '#fff', fontWeight: '600' },
  locationBtn: { marginTop: 12, alignSelf: 'center', padding: 8 },
  locationBtnText: { color: '#2b6ef6', fontWeight: '600' },
  card: { marginTop: 28, backgroundColor: '#fff', padding: 20, borderRadius: 14, shadowColor: '#000', shadowOpacity: 0.05, elevation: 3 },
  city: { fontSize: 22, fontWeight: '700' },
  temp: { fontSize: 48, fontWeight: '800', marginTop: 6 },
  desc: { fontSize: 16, textTransform: 'capitalize', marginTop: 6, color: '#555' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  small: { fontSize: 14, color: '#333' },
  footer: { textAlign: 'center', marginTop: 24, color: '#888' }
});
