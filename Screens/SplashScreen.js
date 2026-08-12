import { View, Image, StyleSheet } from 'react-native';
import React, { useEffect } from 'react';
import * as ExpoSplashScreen from 'expo-splash-screen';

const SPLASH_DURATION = 2000;

const SplashScreen = ({ navigation }) => {
  useEffect(() => {
    // Our own splash is on screen now, so the native one can go.
    ExpoSplashScreen.hideAsync().catch(() => {});

    const timer = setTimeout(() => {
      navigation.replace('Home');
    }, SPLASH_DURATION);

    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Image
        source={require('../assets/splash-icon.png')}
        style={styles.logo}
        resizeMode="contain"
      />
    </View>
  );
};

export default SplashScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 220,
    height: 220,
  },
});
