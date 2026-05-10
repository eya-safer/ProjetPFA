import React, { useContext, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, ActivityIndicator, TouchableOpacity, Alert, Image, Modal, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import { theme } from '../theme/Theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import apiClient, { BASE_URL } from '../api/client';
import { getPrescriptionStatusMeta, getRequiredQuantity } from '../utils/prescriptionStatus';

export default function HistoryScreen() {
  const { user } = useContext(AuthContext);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);

  const getPrescriptionImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    return `${BASE_URL.replace('/api', '')}/uploads/prescriptions/${imageUrl}`;
  };

  const fetchHistory = async () => {
    try {
      setLoading(true);
      if (user && user.id) {
        const response = await apiClient.get(`/prescriptions/history/${user.id}`);
        setHistory(Array.isArray(response.data) ? response.data : []);
      }
    } catch (error) {
      console.error('Failed to fetch history', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchHistory();
    }, [user])
  );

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
       setSelectedPrescription({ imageUrl: data.imageUrl });
       setIsModalVisible(true);
       fetchHistory();
    } else {
       Alert.alert('Analyse terminée', 'Aucun médicament n\'a été détecté sur cette photo. Essayez de prendre une photo plus nette et bien éclairée.');
       fetchHistory();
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
    const selectedImageUrl = getPrescriptionImageUrl(selectedPrescription?.imageUrl);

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
              {selectedImageUrl && (
                <View style={styles.modalPrescriptionImageContainer}>
                  <Image
                    source={{ uri: selectedImageUrl }}
                    style={styles.modalPrescriptionImage}
                  />
                </View>
              )}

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

            <TouchableOpacity 
              style={styles.closeBtn} 
              onPress={() => setIsModalVisible(false)}
            >
              <Text style={styles.closeBtnText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  const handleDelete = (id) => {
    Alert.alert(
      "Supprimer",
      "Voulez-vous vraiment supprimer cette ordonnance de votre historique ?",
      [
        { text: "Annuler", style: "cancel" },
        { 
          text: "Supprimer", 
          style: "destructive", 
          onPress: async () => {
            try {
              setLoading(true);
              await apiClient.delete(`/prescriptions/${id}`);
              fetchHistory();
            } catch (error) {
              console.error('Failed to delete prescription', error);
              Alert.alert('Erreur', 'Impossible de supprimer l\'ordonnance.');
            } finally {
              setLoading(false);
            }
          } 
        }
      ]
    );
  };

  const showAnalysisDetails = (prescription, medicines) => {
    setSelectedPrescription(prescription);
    setAnalysisResult(medicines);
    setIsModalVisible(true);
  };

  const renderHistoryItem = ({ item }) => {
    let medicines = [];
    try {
      if (item.medicinesJson) {
        medicines = JSON.parse(item.medicinesJson);
      }
    } catch (e) {
      console.error("Error parsing medicines JSON", e);
    }

    const formattedDate = item.scanDate ? new Date(item.scanDate).toLocaleDateString('fr-FR', {
      day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
    }) : 'Date inconnue';

    return (
      <TouchableOpacity 
        style={styles.card} 
        onPress={() => showAnalysisDetails(item, medicines)}
      >
        <View style={styles.cardRow}>
          {item.imageUrl && (
            <View style={styles.prescriptionImageContainer}>
              <Image 
                source={{ uri: getPrescriptionImageUrl(item.imageUrl) }} 
                style={styles.prescriptionImage} 
              />
            </View>
          )}
          <View style={styles.cardInfo}>
            <View style={styles.cardHeader}>
              <Text style={styles.dateText}>{formattedDate}</Text>
              <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtnSmall}>
                <MaterialCommunityIcons name="delete-outline" size={20} color={theme.colors.danger} />
              </TouchableOpacity>
            </View>
            
            {medicines.length > 0 ? (
              <View style={styles.medicinesList}>
                {medicines.map((med, idx) => (
                  <View key={idx} style={styles.medicineTag}>
                    <MaterialCommunityIcons name="pill" size={12} color={theme.colors.primary} />
                    <Text style={styles.medicineTagName} numberOfLines={1}>{med.nom}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.noMedicinesText}>Aucun médicament détecté</Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mes Ordonnances</Text>
        <Text style={styles.headerSubtitle}>Historique complet</Text>
      </View>

      <FlatList 
        data={history}
        keyExtractor={(item) => item.id ? item.id.toString() : Math.random().toString()}
        renderItem={renderHistoryItem}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchHistory} />}
        ListEmptyComponent={
          !loading && (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons name="file-document-outline" size={64} color={theme.colors.border} />
              <Text style={styles.emptyText}>Aucun historique trouvé.</Text>
            </View>
          )
        }
      />

      <TouchableOpacity style={styles.fab} onPress={handleScanPrescription}>
        <MaterialCommunityIcons name="camera-plus" size={28} color="#FFF" />
      </TouchableOpacity>
      {renderAnalysisModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.sm,
    backgroundColor: theme.colors.background,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 3,
    zIndex: 10,
  },
  headerTitle: {
    fontSize: theme.typography.sizes.h1,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: theme.typography.sizes.body,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  listContent: {
    padding: theme.spacing.lg,
  },
  card: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardRow: {
    flexDirection: 'row',
  },
  prescriptionImageContainer: {
    width: 80,
    height: 80,
    borderRadius: theme.borderRadius.small,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
    marginRight: theme.spacing.md,
  },
  prescriptionImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  dateText: {
    fontSize: theme.typography.sizes.body,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    flex: 1,
  },
  deleteBtnSmall: {
    padding: 4,
  },
  medicinesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  medicineTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.lightPrimary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 4,
    marginBottom: 4,
    maxWidth: '45%',
  },
  medicineTagName: {
    fontSize: 10,
    color: theme.colors.primary,
    marginLeft: 2,
    fontWeight: theme.typography.weights.medium,
  },
  noMedicinesText: {
    fontSize: theme.typography.sizes.caption,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
  // Modal Styles (same as HomeScreen)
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
  modalPrescriptionImageContainer: {
    width: '100%',
    height: 220,
    borderRadius: theme.borderRadius.medium,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  modalPrescriptionImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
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
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    alignItems: 'center',
    marginBottom: 10,
  },
  closeBtnText: {
    color: '#FFF',
    fontSize: theme.typography.sizes.bodyLarge,
    fontWeight: theme.typography.weights.bold,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  emptyText: {
    marginTop: 16,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.sizes.bodyLarge,
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    backgroundColor: theme.colors.primary,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
    zIndex: 100,
  }
});
