import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  Image,
  Animated,
} from 'react-native';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { Colors } from '../constants/colors';
import AuthStack from './AuthStack';
import AppStack from './AppStack';
import FloatingSocialChat from '../components/common/FloatingSocialChat';
import * as SplashScreen from 'expo-splash-screen';
import {
  registerForPushNotificationsAsync,
  setupNotificationListeners,
} from '../services/notificationService';

export default function RootNavigator() {
  const { user, authenticated, loading } = useAuth();
  const navigationRef = useNavigationContainerRef();
  const [showIntroOverlay, setShowIntroOverlay] = useState(true);
  const introOpacity = useRef(new Animated.Value(1)).current;
  const introScale = useRef(new Animated.Value(0.96)).current;

  useEffect(() => {
    // Hand off from the native padded emblem splash to the branded JS intro seamlessly
    SplashScreen.hideAsync().catch(() => {});
    Animated.spring(introScale, {
      toValue: 1,
      friction: 8,
      tension: 50,
      useNativeDriver: true,
    }).start();
  }, [introScale]);

  useEffect(() => {
    if (!loading && showIntroOverlay) {
      const timer = setTimeout(() => {
        Animated.timing(introOpacity, {
          toValue: 0,
          duration: 320,
          useNativeDriver: true,
        }).start(() => {
          setShowIntroOverlay(false);
        });
      }, 280);

      return () => clearTimeout(timer);
    }
  }, [loading, showIntroOverlay, introOpacity]);

  useEffect(() => {
    if (authenticated) {
      registerForPushNotificationsAsync();
      const unsubscribe = setupNotificationListeners(navigationRef);
      return () => {
        if (unsubscribe) unsubscribe();
      };
    }
  }, [authenticated]);

  // Keying the NavigationContainer by user ID guarantees that on logout or switching accounts,
  // the entire navigation stack is completely destroyed and recreated from scratch at the default route.
  const navKey = user?.id ? `user-session-${user.id}` : 'guest-session';

  return (
    <View style={styles.rootContainer}>
      {!loading && (
        <>
          <NavigationContainer ref={navigationRef} key={navKey}>
            {authenticated ? <AppStack /> : <AuthStack />}
          </NavigationContainer>
          <FloatingSocialChat navigationRef={navigationRef} />
        </>
      )}

      {showIntroOverlay && (
        <Animated.View
          pointerEvents={loading ? 'auto' : 'none'}
          style={[styles.splashOverlay, { opacity: introOpacity }]}
        >
          <Animated.View style={[styles.brandBlock, { transform: [{ scale: introScale }] }]}>
            <Image
              source={require('../../assets/raabtanow-logo-white-transparent.png')}
              style={styles.wordmarkLogo}
              resizeMode="contain"
            />
            <View style={styles.accentDivider} />
            <Text style={styles.urduTagline}>
              رشتہ صرف دو دلوں کے نہیں، دو خاندانوں کے ہوتے ہیں
            </Text>
          </Animated.View>

          <View style={styles.footerLoader}>
            <ActivityIndicator size="small" color={Colors.magenta[400]} />
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: Colors.navy[900],
  },
  splashOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.navy[900],
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    zIndex: 999,
  },
  brandBlock: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmarkLogo: {
    width: 268,
    height: 76,
    marginBottom: 14,
  },
  accentDivider: {
    width: 48,
    height: 2,
    borderRadius: 2,
    backgroundColor: Colors.magenta[500],
    opacity: 0.75,
    marginBottom: 14,
  },
  urduTagline: {
    fontSize: 13.5,
    color: Colors.slate[300],
    textAlign: 'center',
    lineHeight: 22,
  },
  footerLoader: {
    position: 'absolute',
    bottom: 52,
    alignItems: 'center',
  },
});
