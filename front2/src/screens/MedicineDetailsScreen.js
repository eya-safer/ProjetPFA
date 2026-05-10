import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Image } from 'react-native';
import { theme } from '../theme/Theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import apiClient, { BASE_URL } from '../api/client';

export default function MedicineDetailsScreen({ route, navigation }) {
  const { userStockId, item } = route.params;
  const [loading, setLoading] = useState(false);
  const stockItem = item; // Use passed item or fetch by ID if not passed entirely

  const handleDelete = () => {
    Alert.alert(
      "Supprimer du stock",
      "Êtes-vous sûr de vouloir supprimer ce médicament ?",
      [
        { text: "Annuler", style: "cancel" },
        { 
          text: "Supprimer", 
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            try {
              await apiClient.delete(`/stock/${userStockId}`);
              navigation.goBack();
            } catch (error) {
              console.error(error);
              Alert.alert("Erreur", "Impossible de supprimer.");
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  if (!stockItem) {
     return (
        <View style={[styles.container, {justifyContent: 'center', alignItems: 'center'}]}>
           <Text>Chargement...</Text>
        </View>
     );
  }

  const isLowStock = stockItem.quantity < 5;
  const statusColor = isLowStock ? theme.colors.danger : theme.colors.success;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Détails</Text>
        <TouchableOpacity style={styles.menuBtn}>
          <MaterialCommunityIcons name="dots-vertical" size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Out of Stock Warning */}
        {stockItem.quantity === 0 && (
          <View style={styles.outOfStockBanner}>
            <MaterialCommunityIcons name="alert-circle" size={24} color={theme.colors.danger} />
            <Text style={styles.outOfStockText}>Ce médicament est en rupture de stock !</Text>
          </View>
        )}

        {/* Image du médicament */}
        <View style={styles.imageContainer}>
          {stockItem.image ? (
            <Image
              source={{ uri: `${BASE_URL.replace('/api', '')}/uploads/medications/${stockItem.image}` }}
              style={styles.medicineImage}
              resizeMode="contain"
            />
          ) : (
            <MaterialCommunityIcons name="pill" size={80} color={theme.colors.primary} />
          )}
        </View>

        {/* Info Section */}
        <View style={styles.card}>
          <Text style={styles.medName}>{stockItem.medication?.name || 'Inconnu'}</Text>
          <View style={styles.typeBadge}>
             <Text style={styles.typeText}>Médicament</Text>
          </View>
          
          <View style={styles.quantitySection}>
            <MaterialCommunityIcons name="package-variant" size={40} color={statusColor} />
            <View style={styles.quantityNumContainer}>
              <Text style={[styles.quantityBig, { color: statusColor }]}>{stockItem.quantity}</Text>
              <Text style={styles.quantityLabel}>restants</Text>
            </View>
          </View>
        </View>

        {/* Posologie Section (Mocked logic, update backend if needed) */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
             <MaterialCommunityIcons name="clock-outline" size={24} color={theme.colors.primary} />
             <Text style={styles.cardTitle}>Posologie / Notes</Text>
          </View>
          <Text style={styles.cardText}>
            Pas de posologie définie en base de données.
          </Text>
        </View>

        {/* Dates Section */}
        <View style={styles.datesRow}>
           <View style={[styles.card, styles.halfCard]}>
              <MaterialCommunityIcons name="calendar" size={24} color={theme.colors.primary} />
              <Text style={styles.dateLabel}>Date d'achat</Text>
              <Text style={styles.dateValue}>Non définie</Text>
           </View>
           <View style={[styles.card, styles.halfCard]}>
              <MaterialCommunityIcons name="alert-outline" size={24} color={theme.colors.primary} />
              <Text style={styles.dateLabel}>Date d'expiration</Text>
              <Text style={[styles.dateValue, {color: stockItem.expiryDate ? theme.colors.textPrimary : theme.colors.textSecondary}]}>
                 {stockItem.expiryDate || 'N/A'}
              </Text>
           </View>
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={[styles.actionBtn, styles.editBtn]} onPress={() => navigation.navigate('EditMedicine', { item: stockItem })}>
          <Text style={styles.editBtnText}>Modifier</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={handleDelete} disabled={loading}>
          {loading ? <ActivityIndicator color={theme.colors.danger} /> : <Text style={styles.deleteBtnText}>Supprimer</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.sm,
    backgroundColor: theme.colors.background,
  },
  headerTitle: {
    fontSize: theme.typography.sizes.h3,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
  },
  backBtn: {
    padding: 8,
    marginLeft: -8,
  },
  menuBtn: {
    padding: 8,
    marginRight: -8,
  },
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: 120, // space for footer
  },
  imageContainer: {
    height: 200,
    backgroundColor: theme.colors.lightPrimary,
    borderRadius: theme.borderRadius.large,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
    overflow: 'hidden',
  },
  medicineImage: {
    width: '100%',
    height: '100%',
    borderRadius: theme.borderRadius.large,
  },
  card: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.large,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 3,
  },
  medName: {
    fontSize: theme.typography.sizes.h2,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xs,
  },
  typeBadge: {
    backgroundColor: theme.colors.surface,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.small,
    marginBottom: theme.spacing.lg,
  },
  typeText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.sizes.caption,
    fontWeight: theme.typography.weights.medium,
  },
  quantitySection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.medium,
  },
  quantityNumContainer: {
    marginLeft: theme.spacing.md,
    alignItems: 'center',
  },
  quantityBig: {
    fontSize: 32,
    fontWeight: theme.typography.weights.bold,
  },
  quantityLabel: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.sizes.body,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  cardTitle: {
    fontSize: theme.typography.sizes.h3,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    marginLeft: theme.spacing.sm,
  },
  cardText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.sizes.bodyLarge,
    lineHeight: 22,
  },
  datesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfCard: {
    width: '48%',
    alignItems: 'flex-start',
  },
  dateLabel: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.sizes.caption,
    marginTop: theme.spacing.sm,
    marginBottom: 2,
  },
  dateValue: {
    color: theme.colors.border, // Fallback
    fontSize: theme.typography.sizes.bodyLarge,
    fontWeight: theme.typography.weights.semiBold,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  actionBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: theme.borderRadius.medium,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBtn: {
    borderColor: theme.colors.primary,
    marginRight: theme.spacing.sm,
  },
  editBtnText: {
    color: theme.colors.primary,
    fontSize: theme.typography.sizes.button,
    fontWeight: theme.typography.weights.bold,
  },
  deleteBtn: {
    borderColor: theme.colors.danger,
  },
  deleteBtnText: {
    color: theme.colors.danger,
    fontSize: theme.typography.sizes.button,
    fontWeight: theme.typography.weights.bold,
  },
  summaryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.medium,
    marginBottom: theme.spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  summaryName: {
    fontSize: theme.typography.sizes.h3,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
  },
  outOfStockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.lightDanger,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.medium,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.danger,
  },
  outOfStockText: {
    color: theme.colors.danger,
    fontSize: theme.typography.sizes.body,
    fontWeight: theme.typography.weights.bold,
    marginLeft: theme.spacing.sm,
  },
});
