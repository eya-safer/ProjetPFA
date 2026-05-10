import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { theme } from '../theme/Theme';

export default function WelcomeScreen({ navigation }) {
  const player = useVideoPlayer(
    require('../logo/Application_Logo_Intro_A_man_with_brown_hair_wearing_a_blue_shirt_walks_I-PfPde9.mp4'),
    (playerInstance) => {
      playerInstance.loop = true;
      playerInstance.muted = true;
      playerInstance.play();
    }
  );

  return (
    <View style={styles.container}>
      <View style={styles.logoArea}>
        <VideoView
          player={player}
          style={styles.logoVideo}
          contentFit="contain"
          nativeControls={false}
        />
        <Text style={styles.subtitle}>Gérer, économiser, préserver.</Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.primaryButton} onPress={() => navigation.navigate('Login')}>
          <MaterialCommunityIcons name="login" size={20} color={theme.colors.background} />
          <Text style={styles.primaryButtonText}>Se connecter</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryButton} onPress={() => navigation.navigate('Signup')}>
          <MaterialCommunityIcons name="account-plus-outline" size={20} color={theme.colors.primary} />
          <Text style={styles.secondaryButtonText}>Créer un compte</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 48,
    justifyContent: 'space-between',
  },
  logoArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoVideo: {
    width: '82%',
    maxWidth: 320,
    height: 260,
  },
  subtitle: {
    marginTop: theme.spacing.md,
    fontSize: theme.typography.sizes.bodyLarge,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  actions: {
    width: '100%',
  },
  primaryButton: {
    height: 56,
    borderRadius: theme.borderRadius.medium,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: theme.spacing.sm,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonText: {
    color: theme.colors.background,
    fontSize: theme.typography.sizes.button,
    fontWeight: theme.typography.weights.bold,
  },
  secondaryButton: {
    height: 56,
    borderRadius: theme.borderRadius.medium,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.background,
  },
  secondaryButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.sizes.button,
    fontWeight: theme.typography.weights.bold,
  },
});
