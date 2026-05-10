import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  Platform
} from 'react-native';
import { theme } from '../theme/Theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import apiClient from '../api/client';
import { AuthContext } from '../context/AuthContext';

export default function AddMedicineScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  
  // Medication Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedMedication, setSelectedMedication] = useState(null);
  
  // Form Fields
  const [unitType, setUnitType] = useState('PILL');
  const [packageCount, setPackageCount] = useState('');
  const [unitsPerPackage, setUnitsPerPackage] = useState('');
  const [unitCount, setUnitCount] = useState('');
  const [expiryDate, setExpiryDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [image, setImage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Search Debounce
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery.length > 2 && !selectedMedication) {
        performSearch(searchQuery);
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, selectedMedication]);

  const performSearch = async (query) => {
    try {
      setIsSearching(true);
      const response = await apiClient.get(`/medications/search?query=${query}`);
      setSearchResults(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', 'Nous avons besoin de votre permission pour utiliser la caméra.');
      return;
    }

    let result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const onDateChange = (event, selectedDate) => {
    const currentDate = selectedDate || expiryDate;
    setShowDatePicker(Platform.OS === 'ios');
    setExpiryDate(currentDate);
  };

  const totalQuantity = unitType === 'PILL'
    ? (parseInt(packageCount, 10) || 0) * (parseInt(unitsPerPackage, 10) || 0)
    : (parseInt(unitCount, 10) || 0);

  const handleSave = async () => {
    if (!selectedMedication) {
      Alert.alert('Erreur', 'Veuillez sélectionner un médicament dans la liste.');
      return;
    }

    if (!user || !user.id) {
       Alert.alert('Erreur', 'Utilisateur non identifié.');
       return;
    }

    if (totalQuantity <= 0) {
      const message = unitType === 'PILL'
        ? 'Veuillez saisir un nombre de paquets et un nombre de comprimés par paquet valides.'
        : 'Veuillez saisir un nombre de bouteilles valides.';
      Alert.alert('Erreur', message);
      return;
    }

    try {
      setIsSubmitting(true);
      
      const formData = new FormData();
      formData.append('userId', user.id);
      formData.append('medicationId', selectedMedication.id);
      formData.append('quantity', totalQuantity.toString());
      formData.append('unitType', unitType);
      formData.append('expiryDate', expiryDate.toISOString().split('T')[0]);

      if (image) {
        const filename = image.split('/').pop();
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : `image`;
        
        formData.append('image', {
          uri: image,
          name: filename,
          type: type,
        });
      }

      await apiClient.post('/stock/manual', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      Alert.alert('Succès', 'Médicament ajouté au stock avec succès !', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      console.error('Save error:', error);
      Alert.alert('Erreur', 'Impossible d\'ajouter le médicament au stock.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectMedication = (med) => {
    setSelectedMedication(med);
    setSearchQuery(med.name);
    setSearchResults([]);
  };

  const clearSelection = () => {
    setSelectedMedication(null);
    setSearchQuery('');
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ajout Manuel</Text>
      </View>

      <View style={styles.form}>
        {/* Medication Search */}
        <Text style={styles.label}>Nom du médicament</Text>
        <View style={styles.searchWrapper}>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Rechercher (ex: Doliprane)"
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                if (selectedMedication) setSelectedMedication(null);
              }}
            />
            {selectedMedication && (
              <TouchableOpacity onPress={clearSelection} style={styles.clearIcon}>
                <MaterialCommunityIcons name="close-circle" size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            )}
            {isSearching && <ActivityIndicator size="small" color={theme.colors.primary} style={styles.loader} />}
          </View>

          {searchResults.length > 0 && !selectedMedication && (
            <ScrollView 
              style={styles.resultsList} 
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled={true}
              showsVerticalScrollIndicator={true}
              persistentScrollbar={true}
            >
              {searchResults.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.resultItem}
                  onPress={() => selectMedication(item)}
                >
                  <MaterialCommunityIcons name="pill" size={18} color={theme.colors.primary} style={styles.resultIcon} />
                  <Text style={styles.resultText}>{item.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Quantity */}
        <Text style={styles.label}>Type de conditionnement</Text>
        <View style={styles.unitTypeRow}>
          <TouchableOpacity
            style={[styles.unitTypeButton, unitType === 'PILL' && styles.unitTypeButtonActive]}
            onPress={() => {
              setUnitType('PILL');
              setUnitCount('');
            }}
          >
            <Text style={[styles.unitTypeText, unitType === 'PILL' && styles.unitTypeTextActive]}>Comprimés / gélules</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.unitTypeButton, unitType === 'BOTTLE' && styles.unitTypeButtonActive]}
            onPress={() => {
              setUnitType('BOTTLE');
              setPackageCount('');
              setUnitsPerPackage('');
            }}
          >
            <Text style={[styles.unitTypeText, unitType === 'BOTTLE' && styles.unitTypeTextActive]}>Bouteille / flacon</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Quantité</Text>
        {unitType === 'PILL' ? (
          <View style={styles.quantityRow}>
            <View style={styles.quantityField}>
              <Text style={styles.smallLabel}>Nombre de paquets</Text>
              <TextInput
                style={styles.quantityInput}
                placeholder="0"
                keyboardType="numeric"
                value={packageCount}
                onChangeText={setPackageCount}
              />
            </View>
            <View style={styles.quantityField}>
              <Text style={styles.smallLabel}>Comprimés par paquet</Text>
              <TextInput
                style={styles.quantityInput}
                placeholder="0"
                keyboardType="numeric"
                value={unitsPerPackage}
                onChangeText={setUnitsPerPackage}
              />
            </View>
          </View>
        ) : (
          <View style={styles.quantityRow}>
            <View style={styles.quantityField}>
              <Text style={styles.smallLabel}>Nombre de bouteilles</Text>
              <TextInput
                style={styles.quantityInput}
                placeholder="0"
                keyboardType="numeric"
                value={unitCount}
                onChangeText={setUnitCount}
              />
            </View>
          </View>
        )}

        <View style={styles.totalBox}>
          <Text style={styles.totalLabel}>Total calculé</Text>
          <Text style={styles.totalValue}>{totalQuantity} {unitType === 'PILL' ? 'comprimé(s)' : 'bouteille(s)'}</Text>
        </View>

        {/* Expiry Date */}
        <Text style={styles.label}>Date de péremption</Text>
        <TouchableOpacity style={styles.datePickerButton} onPress={() => setShowDatePicker(true)}>
          <MaterialCommunityIcons name="calendar" size={20} color={theme.colors.primary} />
          <Text style={styles.datePickerText}>{expiryDate.toLocaleDateString()}</Text>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={expiryDate}
            mode="date"
            display="default"
            onChange={onDateChange}
            minimumDate={new Date()}
          />
        )}

        {/* Image Selection */}
        <Text style={styles.label}>Image du médicament (optionnel)</Text>
        <View style={styles.imageActions}>
          <TouchableOpacity style={styles.imageButton} onPress={pickImage}>
            <MaterialCommunityIcons name="image-plus" size={24} color={theme.colors.primary} />
            <Text style={styles.imageButtonText}>Galerie</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.imageButton} onPress={takePhoto}>
            <MaterialCommunityIcons name="camera-plus" size={24} color={theme.colors.primary} />
            <Text style={styles.imageButtonText}>Caméra</Text>
          </TouchableOpacity>
        </View>

        {image && (
          <View style={styles.previewContainer}>
            <Image source={{ uri: image }} style={styles.previewImage} />
            <TouchableOpacity style={styles.removeImage} onPress={() => setImage(null)}>
              <MaterialCommunityIcons name="close" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        )}

        {/* Submit */}
        <TouchableOpacity
          style={[styles.submitButton, isSubmitting && styles.disabledButton]}
          onPress={handleSave}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitButtonText}>Ajouter au Stock</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    paddingBottom: theme.spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  backButton: {
    marginRight: theme.spacing.md,
  },
  headerTitle: {
    fontSize: theme.typography.sizes.h2,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
  },
  form: {
    paddingHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
  },
  label: {
    fontSize: theme.typography.sizes.body,
    fontWeight: theme.typography.weights.semiBold,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xs,
    marginTop: theme.spacing.md,
  },
  searchWrapper: {
    zIndex: 2000,
    position: 'relative',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.medium,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    height: 50,
  },
  input: {
    flex: 1,
    height: '100%',
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.bodyLarge,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.bodyLarge,
  },
  quantityInput: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.medium,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    height: 50,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.bodyLarge,
  },
  quantityRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  quantityField: {
    flex: 1,
  },
  unitTypeRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  unitTypeButton: {
    flex: 1,
    borderRadius: theme.borderRadius.medium,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
  },
  unitTypeButtonActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  unitTypeText: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.body,
    fontWeight: theme.typography.weights.medium,
  },
  unitTypeTextActive: {
    color: theme.colors.background,
  },
  smallLabel: {
    fontSize: theme.typography.sizes.caption,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  totalBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.lightPrimary,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  totalLabel: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.sizes.body,
  },
  totalValue: {
    color: theme.colors.primary,
    fontSize: theme.typography.sizes.bodyLarge,
    fontWeight: theme.typography.weights.bold,
  },
  clearIcon: {
    marginLeft: theme.spacing.sm,
  },
  loader: {
    marginLeft: theme.spacing.sm,
  },
  resultsList: {
    marginTop: theme.spacing.xs,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.medium,
    borderWidth: 1,
    borderColor: theme.colors.border,
    maxHeight: 220,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 3000,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  resultIcon: {
    marginRight: theme.spacing.sm,
  },
  resultText: {
    fontSize: theme.typography.sizes.body,
    color: theme.colors.textPrimary,
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.medium,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    height: 50,
  },
  datePickerText: {
    marginLeft: theme.spacing.sm,
    fontSize: theme.typography.sizes.bodyLarge,
    color: theme.colors.textPrimary,
  },
  imageActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.xs,
  },
  imageButton: {
    flex: 0.48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.lightPrimary,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderStyle: 'dashed',
  },
  imageButtonText: {
    marginLeft: theme.spacing.sm,
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.semiBold,
  },
  previewContainer: {
    marginTop: theme.spacing.md,
    position: 'relative',
    alignSelf: 'center',
  },
  previewImage: {
    width: 200,
    height: 150,
    borderRadius: theme.borderRadius.medium,
  },
  removeImage: {
    position: 'absolute',
    top: -10,
    right: -10,
    backgroundColor: theme.colors.danger,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  submitButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.medium,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: theme.spacing.xl,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: theme.typography.sizes.button,
    fontWeight: theme.typography.weights.bold,
  },
  disabledButton: {
    opacity: 0.7,
  }
});
