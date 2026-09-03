import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  BackHandler,
  Platform,
  RefreshControl,
  ScrollView,
  Alert,
} from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';
import NetInfo from '@react-native-community/netinfo';
import { SafeAreaView } from 'react-native-safe-area-context';

const SITE_URL = 'https://indianweb.org/book_apps/';

// Trailing slashes and query strings shouldn't stop us recognising the home page.
const normalizeUrl = url => (url || '').split('?')[0].split('#')[0].replace(/\/+$/, '');
const HOME_URL = normalizeUrl(SITE_URL);
const isHomeUrl = url => normalizeUrl(url) === HOME_URL;

const HomeScreen = () => {
  const webViewRef = useRef(null);
  const canGoBackRef = useRef(false);
  
  const currentUrlRef = useRef(SITE_URL);
  const isExitPromptOpenRef = useRef(false);

  const [isConnected, setIsConnected] = useState(null); // null = still checking
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);

  // Watch the network state for the whole life of the screen.
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected && state.isInternetReachable !== false);
    });

    NetInfo.fetch().then(state => {
      setIsConnected(state.isConnected && state.isInternetReachable !== false);
    });

    return () => unsubscribe();
  }, []);

  const confirmExit = useCallback(() => {
    if (isExitPromptOpenRef.current) return;
    isExitPromptOpenRef.current = true;

    Alert.alert(
      'Exit App',
      'Are you sure you want to close ChristiyoGeet?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => {
            isExitPromptOpenRef.current = false;
          },
        },
        {
          text: 'Exit',
          style: 'destructive',
          onPress: () => {
            isExitPromptOpenRef.current = false;
            BackHandler.exitApp();
          },
        },
      ],
      {
        cancelable: true,
        onDismiss: () => {
          isExitPromptOpenRef.current = false;
        },
      }
    );
  }, []);

  // Android hardware back: go back inside the site, and ask before leaving the app
  // once we're sitting on the home URL.
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (isHomeUrl(currentUrlRef.current)) {
          confirmExit();
          return true;
        }

        if (canGoBackRef.current && webViewRef.current) {
          webViewRef.current.goBack();
          return true;
        }

        confirmExit();
        return true;
      }
    );

    return () => subscription.remove();
  }, [confirmExit]);

  const handleRetry = useCallback(async () => {
    setIsRetrying(true);
    const state = await NetInfo.fetch();
    const online = state.isConnected && state.isInternetReachable !== false;
    setIsConnected(online);

    if (online) {
      setHasLoadError(false);
      setIsLoading(true);
      webViewRef.current?.reload();
    }
    setIsRetrying(false);
  }, []);

  // First network check hasn't come back yet.
  if (isConnected === null) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  // Offline, or the page itself failed to load.
  if (!isConnected || hasLoadError) {
    const offline = !isConnected;

    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={styles.errorScroll}
          refreshControl={
            <RefreshControl refreshing={isRetrying} onRefresh={handleRetry} />
          }>
          <View style={styles.iconCircle}>
            <Text style={styles.iconGlyph}>{offline ? '📶' : '⚠️'}</Text>
          </View>

          <Text style={styles.errorTitle}>
            {offline ? 'No Internet Connection' : "Couldn't Load the Page"}
          </Text>

          <Text style={styles.errorMessage}>
            {offline
              ? 'You appear to be offline. Check your Wi-Fi or mobile data and try again.'
              : 'Something went wrong while loading. Please try again in a moment.'}
          </Text>

          <TouchableOpacity
            style={[styles.retryButton, isRetrying && styles.retryButtonBusy]}
            onPress={handleRetry}
            activeOpacity={0.85}
            disabled={isRetrying}>
            {isRetrying ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.retryText}>Try Again</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.hint}>Pull down to refresh</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <WebView
        ref={webViewRef}
        source={{ uri: SITE_URL }}
        style={styles.webview}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        allowsBackForwardNavigationGestures
        pullToRefreshEnabled
        setSupportMultipleWindows={false}
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback
        onLoadStart={() => setHasLoadError(false)}
        onLoadEnd={() => setIsLoading(false)}
        onNavigationStateChange={navState => {
          canGoBackRef.current = navState.canGoBack;
          currentUrlRef.current = navState.url;
        }}
        onError={() => {
          setIsLoading(false);
          setHasLoadError(true);
        }}
        onHttpError={({ nativeEvent }) => {
          if (nativeEvent.statusCode >= 500) {
            setIsLoading(false);
            setHasLoadError(true);
          }
        }}
      />

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      )}
    </SafeAreaView>
  );
};

export default HomeScreen;

const COLORS = {
  primary: '#2563EB',
  background: '#FFFFFF',
  surface: '#E6F4FE',
  title: '#0F172A',
  body: '#64748B',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webview: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  errorScroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  iconCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  iconGlyph: {
    fontSize: 44,
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.title,
    textAlign: 'center',
    marginBottom: 10,
  },
  errorMessage: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.body,
    textAlign: 'center',
    marginBottom: 32,
  },
  retryButton: {
    minWidth: 180,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  retryButtonBusy: {
    opacity: 0.8,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  hint: {
    marginTop: 18,
    fontSize: 13,
    color: COLORS.body,
  },
});
