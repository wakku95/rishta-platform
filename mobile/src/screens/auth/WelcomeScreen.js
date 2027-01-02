import React from 'react';
import { View, Text, StyleSheet, StatusBar, Image, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants/colors';
import Button from '../../components/common/Button';
import BackgroundShapes from '../../components/common/BackgroundShapes';
import MatrimonialHeroAnimation from '../../components/common/MatrimonialHeroAnimation';
import { Ionicons } from '@expo/vector-icons';

export default function WelcomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.canvas} />
      <BackgroundShapes variant="welcome" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          {
            paddingTop: Math.max(insets.top, 16) + 10,
            paddingBottom: Math.max(insets.bottom, 16) + 20,
          },
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Brand Header with Crisp HD Emblem + Native Typography */}
        <View style={styles.heroSection}>
          <View style={styles.brandHero}>
            <Image
              source={require('../../../assets/raabtanow-icon.png')}
              style={styles.brandEmblem}
              resizeMode="contain"
            />
            <Text style={styles.brandTitle}>
              Raabta<Text style={styles.brandTitleAccent}>Now</Text>
            </Text>
            <Text style={styles.brandSubtitle}>Privacy-First Pakistani Matrimonial</Text>
          </View>

          {/* Lightweight Seamless Looping Matrimonial Animation */}
          <MatrimonialHeroAnimation />

          <View style={styles.taglineCard}>
            <Text style={styles.urduTagline}>خاندانی وقار اور مکمل پردہ داری کے ساتھ بااعتماد رشتے</Text>
            <Text style={styles.enTagline}>
              Pakistani families connecting with mutual respect, zero public photo scraping, and CNIC identity review.
            </Text>
          </View>

          {/* Feature Highlights */}
          <View style={styles.featuresList}>
            <View style={styles.featureItem}>
              <View style={[styles.featureIconWrap, { backgroundColor: '#ECFDF5', borderColor: '#C6EBD8' }]}>
                <Ionicons name="shield-checkmark" size={16} color="#166545" />
              </View>
              <Text style={styles.featureText}>CNIC & Live Selfie Identity Review</Text>
            </View>
            <View style={styles.featureItem}>
              <View style={[styles.featureIconWrap, { backgroundColor: '#FCE7F0', borderColor: '#F7C6DA' }]}>
                <Ionicons name="eye-off" size={16} color="#9D1450" />
              </View>
              <Text style={styles.featureText}>Private Biodata — No Public Photos or Phones</Text>
            </View>
            <View style={styles.featureItem}>
              <View style={[styles.featureIconWrap, { backgroundColor: '#FFF7DF', borderColor: '#F3DC94' }]}>
                <Ionicons name="people" size={16} color="#7A5600" />
              </View>
              <Text style={styles.featureText}>Family-Friendly Assisted Matchmaker</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsSection}>
          <Button
            title="Sign In to Account"
            onPress={() => navigation.navigate('Login')}
            variant="primary"
            size="lg"
            style={styles.primaryButton}
          />
          <Button
            title="Register Free Profile"
            onPress={() => navigation.navigate('Register')}
            variant="secondary"
            size="lg"
            style={styles.secondaryButton}
          />
          <TouchableOpacity
            style={styles.exploreGuestButton}
            onPress={() => navigation.navigate('GuestMatches')}
            activeOpacity={0.8}
          >
            <Ionicons name="search-outline" size={16} color={Colors.brand.purple} />
            <Text style={styles.exploreGuestText}>
              Browse Rishta Profiles / رشتے دیکھیں
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface.canvas,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 22,
  },
  heroSection: {
    alignItems: 'center',
    paddingTop: 14,
  },
  brandHero: {
    alignItems: 'center',
    marginBottom: 14,
  },
  brandEmblem: {
    width: 54,
    height: 54,
    borderRadius: 14,
    marginBottom: 8,
  },
  brandTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: Colors.text.primary,
    letterSpacing: -0.6,
  },
  brandTitleAccent: {
    color: Colors.brand.accent,
  },
  brandSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 1.4,
    marginTop: 3,
  },
  taglineCard: {
    width: '100%',
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    borderRadius: 16,
    padding: 15,
    alignItems: 'center',
    marginBottom: 14,
    shadowColor: '#6B2F8F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  urduTagline: {
    fontSize: 15.5,
    fontWeight: '700',
    color: Colors.brand.purpleDark,
    textAlign: 'center',
    marginBottom: 6,
    lineHeight: 24,
  },
  enTagline: {
    fontSize: 13,
    color: Colors.text.body,
    textAlign: 'center',
    lineHeight: 19,
  },
  featuresList: {
    width: '100%',
    gap: 9,
    marginBottom: 18,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface.card,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.surface.border,
  },
  featureIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
    fontSize: 13,
    color: Colors.text.primary,
    fontWeight: '600',
  },
  actionsSection: {
    paddingBottom: 12,
    gap: 10,
  },
  primaryButton: {
    shadowColor: '#D9A720',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 3,
  },
  secondaryButton: {
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
  },
  exploreGuestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: Colors.surface.header,
    borderWidth: 1,
    borderColor: Colors.surface.iconBorder,
    marginTop: 2,
  },
  exploreGuestText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.brand.purple,
  },
});
