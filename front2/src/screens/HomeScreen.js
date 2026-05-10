import React, { useContext, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert, Modal } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AuthContext } from '../context/AuthContext';
import { theme } from '../theme/Theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import apiClient, { BASE_URL } from '../api/client';
import { Image } from 'react-native';
import { getPrescriptionStatusMeta, getRequiredQuantity } from '../utils/prescriptionStatus';

export default function HomeScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [urgentCount, setUrgentCount] = useState(0);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      if (user && user.id) {
        // Fetch random stock for home screen
        const response = await apiClient.get(`/stock/${user.id}/random?limit=4`);
        const data = Array.isArray(response.data) ? response.data : [];
        setStock(data);

        // Calculate urgent expiring (less than 30 days)
        const now = new Date();
        const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
        let urgent = 0;
        data.forEach(item => {
           if(item.expiryDate) {
              const exp = new Date(item.expiryDate);
              if (exp.getTime() - now.getTime() < thirtyDaysMs) urgent++;
           }
        });
        setUrgentCount(urgent);
      }
    } catch (error) {
      console.error('Failed to load dashboard data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const analyzePrescriptionImage = async (imageUri) => {
    if (!user || !user.id) {
      Alert.alert('Erreur', 'Utilisateur non identifié. Veuillez vous reconnecter.');
      return;
    }

    setLoading(true);
    let formData = new FormData();
    let filename = imageUri.split('/').pop();
    let match = /\.(\w+)$/.exec(filename);
    let type = match ? `image/${match[1].toLowerCase()}` : 'image/jpeg';

    if (!match) filename = 'prescription.jpg';

    formData.append('file', {
      uri: imageUri,
      name: filename,
      type: type,
    });

    const response = await apiClient.post(`/prescriptions/analyze?userId=${user.id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Accept': 'application/json',
      },
    });

    const data = response.data;
    console.log('Analyse response:', data);

    if (data && data.medicines && data.medicines.length > 0) {
      setAnalysisResult(data.medicines);
      setIsModalVisible(true);
      fetchDashboardData();
    } else {
      Alert.alert('Analyse terminée', "Aucun médicament n'a été détecté sur cette photo. Essayez de prendre une photo plus nette et bien éclairée.");
    }
  };

  const openPrescriptionCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission refusée', 'Nous avons besoin de la permission de la caméra pour scanner une ordonnance.');
        return;
      }

      let result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        await analyzePrescriptionImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error scanning prescription:', error);
      Alert.alert('Erreur', error.message || "Impossible d'analyser l'ordonnance. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
    }
  };

  const importPrescriptionFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission refusée', 'Nous avons besoin de la permission de la galerie pour importer une ordonnance.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        await analyzePrescriptionImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error importing prescription:', error);
      Alert.alert('Erreur', error.message || "Impossible d'importer l'ordonnance. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
    }
  };

  const handleScanPrescription = () => {
    Alert.alert(
      'Ordonnance',
      "Choisissez la source de l'image.",
      [
        { text: 'Caméra', onPress: openPrescriptionCamera },
        { text: 'Galerie', onPress: importPrescriptionFromGallery },
        { text: 'Annuler', style: 'cancel' },
      ]
    );
  };

  const renderAnalysisModal = () => {
    if (!analysisResult) return null;

    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={isModalVisible}
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Analyse de l'ordonnance</Text>
              <TouchableOpacity onPress={() => setIsModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              <Text style={styles.modalSubtitle}>Nous avons détecté les médicaments suivants :</Text>
              
              {analysisResult.map((item, index) => {
                const status = getPrescriptionStatusMeta(item);

                return (
                  <View key={index} style={styles.analysisItem}>
                    <View style={styles.analysisItemHeader}>
                      <Text style={styles.analysisItemName}>{item.nom}</Text>
                      <View style={[styles.statusBadge, { backgroundColor: status.color + '20' }]}>
                        <Text style={[styles.statusBadgeText, { color: status.color }]}>{status.label}</Text>
                      </View>
                    </View>
                    
                    <Text style={styles.analysisItemDetails}>
                      Posologie : {item.frequence_par_jour} fois/jour pendant {item.nombre_de_jours} jours
                    </Text>
                    
                    <View style={styles.stockComparison}>
                      <View style={styles.stockInfoItem}>
                        <Text style={styles.stockInfoLabel}>En stock</Text>
                        <Text style={styles.stockInfoValue}>{item.quantiteEnStock || 0}</Text>
                      </View>
                      <View style={styles.stockInfoItem}>
                        <Text style={styles.stockInfoLabel}>Requis</Text>
                        <Text style={styles.stockInfoValue}>{getRequiredQuantity(item)}</Text>
                      </View>
                      <View style={styles.stockInfoItem}>
                        <Text style={styles.stockInfoLabel}>Manquant</Text>
                        <Text style={[styles.stockInfoValue, { color: item.quantiteManquante > 0 ? theme.colors.danger : theme.colors.success }]}>
                          {item.quantiteManquante || 0}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={styles.secondaryModalBtn} 
                onPress={() => setIsModalVisible(false)}
              >
                <Text style={styles.secondaryModalBtnText}>Fermer</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.closeBtn} 
                onPress={() => {
                  setIsModalVisible(false);
                  navigation.navigate('HistoryTab');
                }}
              >
                <Text style={styles.closeBtnText}>Voir l'historique</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  const renderStockToWatch = () => {
    if (stock.length === 0) {
      return <Text style={{ color: theme.colors.textSecondary, marginTop: 10 }}>Aucun médicament en stock.</Text>;
    }

    return stock.slice(0, 3).map((item, index) => {
      const isLowStock = item.quantity < 5;
      const isExpiring = false; // Add logic for expiring visually if needed

      return (
        <TouchableOpacity 
          key={index} 
          style={styles.stockCard}
          onPress={() => navigation.navigate('MedicineDetails', { userStockId: item.id, item: item })}
        >
          <View style={styles.stockIconContainer}>
            {item.image ? (
              <Image 
                source={{ uri: `${BASE_URL.replace('/api', '')}/uploads/medications/${item.image}` }} 
                style={styles.stockImage} 
              />
            ) : (
              <MaterialCommunityIcons name="pill" size={24} color={theme.colors.primary} />
            )}
          </View>
          <View style={styles.stockInfo}>
            <Text style={styles.stockName} numberOfLines={1}>{item.medication?.name || 'Inconnu'}</Text>
            <View style={styles.badgeContainer}>
              <View style={[styles.badge, { backgroundColor: isLowStock ? theme.colors.warning : theme.colors.success }]}>
                <Text style={styles.badgeText}>{item.quantity} restants</Text>
              </View>
              {item.expiryDate && (
                <View style={[styles.badge, { backgroundColor: theme.colors.border, marginLeft: 5 }]}>
                   <Text style={[styles.badgeText, {color: theme.colors.textPrimary}]}>Exp: {item.expiryDate}</Text>
                </View>
              )}
            </View>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      );
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Bonjour, {user?.name?.split(' ')[0] || 'Utilisateur'} 👋</Text>
          <Text style={styles.subtitle}>Voici votre suivi de santé</Text>
        </View>
        <TouchableOpacity style={styles.notificationBtn} onPress={() => navigation.navigate('Notifications')}>
          <MaterialCommunityIcons name="bell-outline" size={24} color={theme.colors.textPrimary} />
          {urgentCount > 0 && (
            <View style={styles.badgeAlert}>
              <Text style={styles.badgeAlertText}>{urgentCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchDashboardData} />}
      >
        {/* Section Urgent Notifications */}
        {urgentCount > 0 && (
          <View style={styles.urgentCard}>
            <View style={styles.urgentHeader}>
              <MaterialCommunityIcons name="alert-circle" size={24} color={theme.colors.danger} />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={styles.urgentTitle}>{urgentCount} médicament(s) expire(nt) bientôt</Text>
                <Text style={styles.urgentText}>Vérifiez votre stock</Text>
              </View>
              <TouchableOpacity style={styles.urgentBtn} onPress={() => navigation.navigate('StockTab')}>
                <Text style={styles.urgentBtnText}>Voir</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.gridContainer}>
          <TouchableOpacity style={styles.actionCard} onPress={handleScanPrescription}>
            <View style={styles.actionIcon}>
              <MaterialCommunityIcons name="camera-outline" size={28} color={theme.colors.primary} />
            </View>
            <Text style={styles.actionText}>Scanner</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionCard} onPress={() => navigation.navigate('StockTab')}>
            <View style={styles.actionIcon}>
              <MaterialCommunityIcons name="package-variant-closed" size={28} color={theme.colors.primary} />
            </View>
            <Text style={styles.actionText}>Mon Stock</Text>
            <Text style={styles.actionSubtext}>{stock.length} médicaments</Text>
          </TouchableOpacity>
        </View>

        {/* Stock to watch */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Stock à surveiller</Text>
          <TouchableOpacity onPress={() => navigation.navigate('StockTab')}>
            <Text style={styles.sectionLink}>Tout voir</Text>
          </TouchableOpacity>
        </View>

        {renderStockToWatch()}

      </ScrollView>
      {renderAnalysisModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 60,
    paddingBottom: theme.spacing.md,
    backgroundColor: theme.colors.background,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 3,
    zIndex: 10,
  },
  greeting: {
    fontSize: theme.typography.sizes.h2,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
  },
  subtitle: {
    fontSize: theme.typography.sizes.body,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  notificationBtn: {
    position: 'relative',
    padding: 8,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.full,
  },
  badgeAlert: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: theme.colors.danger,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.background,
  },
  badgeAlertText: {
    color: theme.colors.background,
    fontSize: 10,
    fontWeight: theme.typography.weights.bold,
  },
  scrollContent: {
    padding: theme.spacing.lg,
  },
  urgentCard: {
    backgroundColor: theme.colors.lightDanger,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.danger,
    marginBottom: theme.spacing.lg,
  },
  urgentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  urgentTitle: {
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.danger,
    fontSize: theme.typography.sizes.bodyLarge,
  },
  urgentText: {
    fontSize: theme.typography.sizes.caption,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  urgentBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.small,
    borderWidth: 1,
    borderColor: theme.colors.danger,
  },
  urgentBtnText: {
    color: theme.colors.danger,
    fontSize: theme.typography.sizes.caption,
    fontWeight: theme.typography.weights.semiBold,
  },
  gridContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xl,
  },
  actionCard: {
    width: '48%',
    backgroundColor: theme.colors.lightPrimary,
    borderRadius: theme.borderRadius.large,
    padding: theme.spacing.lg,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  actionIcon: {
    marginBottom: theme.spacing.md,
  },
  actionText: {
    fontSize: theme.typography.sizes.bodyLarge,
    fontWeight: theme.typography.weights.semiBold,
    color: theme.colors.textPrimary,
  },
  actionSubtext: {
    fontSize: theme.typography.sizes.caption,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: theme.typography.sizes.h3,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
  },
  sectionLink: {
    color: theme.colors.primary,
    fontSize: theme.typography.sizes.body,
    fontWeight: theme.typography.weights.semiBold,
  },
  stockCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  stockIconContainer: {
    width: 48,
    height: 48,
    borderRadius: theme.borderRadius.small,
    backgroundColor: theme.colors.lightPrimary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
    overflow: 'hidden',
  },
  stockImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  stockInfo: {
    flex: 1,
  },
  stockName: {
    fontSize: theme.typography.sizes.bodyLarge,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    marginBottom: 4,
  },
  badgeContainer: {
    flexDirection: 'row',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.small,
  },
  badgeText: {
    color: theme.colors.background,
    fontSize: 10,
    fontWeight: theme.typography.weights.bold,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  modalTitle: {
    fontSize: theme.typography.sizes.h2,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
  },
  modalSubtitle: {
    fontSize: theme.typography.sizes.body,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  modalScroll: {
    marginBottom: theme.spacing.lg,
  },
  analysisItem: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  analysisItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.xs,
  },
  analysisItemName: {
    fontSize: theme.typography.sizes.bodyLarge,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.small,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: theme.typography.weights.bold,
  },
  analysisItemDetails: {
    fontSize: theme.typography.sizes.body,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  stockComparison: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.background,
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.small,
  },
  stockInfoItem: {
    alignItems: 'center',
    flex: 1,
  },
  stockInfoLabel: {
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginBottom: 2,
  },
  stockInfoValue: {
    fontSize: theme.typography.sizes.body,
    fontWeight: theme.typography.weights.semiBold,
    color: theme.colors.textPrimary,
  },
  closeBtn: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#FFF',
    fontSize: theme.typography.sizes.bodyLarge,
    fontWeight: theme.typography.weights.bold,
  },
  modalActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: 10,
  },
  secondaryModalBtn: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  secondaryModalBtnText: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.bodyLarge,
    fontWeight: theme.typography.weights.bold,
  }
});
