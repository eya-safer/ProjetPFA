import React, { useContext, useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, TextInput, Image, ActivityIndicator } from 'react-native';
import { AuthContext } from '../context/AuthContext';
import { theme } from '../theme/Theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import apiClient, { BASE_URL } from '../api/client';

export default function StockScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [stock, setStock] = useState([]);
  const [filteredStock, setFilteredStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('Tous');
  const [updatingIds, setUpdatingIds] = useState([]);

  const filters = ['Tous', 'Expiration proche', 'Stock faible', 'Disponibles'];

  const fetchStock = async () => {
    try {
      setLoading(true);
      if (user && user.id) {
        const response = await apiClient.get(`/stock/${user.id}`);
        setStock(Array.isArray(response.data) ? response.data : []);
      }
    } catch (error) {
      console.error('Failed to load stock data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStock();
  }, [user]);

  useEffect(() => {
    applyFilters();
  }, [stock, searchQuery, activeFilter]);

  const updateStockQuantity = async (item, delta) => {
    const currentQuantity = Number(item.quantity) || 0;
    const nextQuantity = Math.max(0, currentQuantity + delta);
    if (nextQuantity === currentQuantity) return;

    setUpdatingIds(prev => [...prev, item.id]);
    try {
      const formData = new FormData();
      formData.append('quantity', nextQuantity.toString());

      await apiClient.put(`/stock/${item.id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setStock(prev => prev.map(stockItem => stockItem.id === item.id ? {
        ...stockItem,
        quantity: nextQuantity,
      } : stockItem));
    } catch (error) {
      console.error('Failed to update quantity', error);
    } finally {
      setUpdatingIds(prev => prev.filter(id => id !== item.id));
    }
  };

  const applyFilters = () => {
    let result = Array.isArray(stock) ? stock : [];

    // Search query
    if (searchQuery) {
      result = result.filter(item => 
         item.medication?.name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter Chips
    const now = new Date();
    const sixtyDaysMs = 60 * 24 * 60 * 60 * 1000;
    if (activeFilter === 'Expiration proche') {
      result = result.filter(item => {
        if (!item.expiryDate) return false;
        const exp = new Date(item.expiryDate);
        return (exp.getTime() - now.getTime() < sixtyDaysMs);
      });
    } else if (activeFilter === 'Stock faible') {
      result = result.filter(item => item.quantity < 10);
    } else if (activeFilter === 'Disponibles') {
      result = result.filter(item => item.quantity > 0);
    }

    setFilteredStock(result);
  };

  const renderStockItem = ({ item }) => {
    const isLowStock = item.quantity < 5;
    const isMediumStock = item.quantity >= 5 && item.quantity < 10;
    const qtyColor = isLowStock ? theme.colors.danger : (isMediumStock ? theme.colors.warning : theme.colors.success);
    const qtyUnitLabel = item.unitType === 'BOTTLE' ? 'bouteille(s)' : 'comprimé(s)';
    
    let expColor = theme.colors.border;
    let expTextColor = theme.colors.textPrimary;
    if (item.expiryDate) {
       const exp = new Date(item.expiryDate);
       const now = new Date();
       const diff = exp.getTime() - now.getTime();
       if (diff < 30 * 24 * 60 * 60 * 1000) {
          expColor = theme.colors.danger;
          expTextColor = theme.colors.background;
       } else if (diff < 60 * 24 * 60 * 60 * 1000) {
          expColor = theme.colors.warning;
          expTextColor = theme.colors.background;
       }
    }

    return (
      <TouchableOpacity 
        style={styles.card}
        onPress={() => navigation.navigate('MedicineDetails', { userStockId: item.id, item: item })}
      >
        <View style={styles.cardIcon}>
          {item.image ? (
            <Image 
              source={{ uri: `${BASE_URL.replace('/api', '')}/uploads/medications/${item.image}` }} 
              style={styles.cardImage} 
            />
          ) : (
            <MaterialCommunityIcons name="pill" size={24} color={theme.colors.primary} />
          )}
        </View>
        <View style={styles.cardContent}>
          <Text style={styles.cardTitle}>{item.medication?.name || 'Inconnu'}</Text>
          <Text style={styles.cardSubtitle}>Qté: {item.quantity} {qtyUnitLabel}</Text>
          <View style={styles.badges}>
            <View style={[styles.badge, { backgroundColor: qtyColor }]}>
              <Text style={[styles.badgeText, {color: theme.colors.background}]}>{item.quantity} {qtyUnitLabel}</Text>
            </View>
            {item.expiryDate && (
              <View style={[styles.badge, { backgroundColor: expColor, marginLeft: 6 }]}>
                <Text style={[styles.badgeText, {color: expTextColor}]}>Exp: {item.expiryDate}</Text>
              </View>
            )}
          </View>
          <View style={styles.quantityButtonsRow}>
            <TouchableOpacity
              style={[styles.quantityButton, updatingIds.includes(item.id) && styles.quantityButtonDisabled]}
              onPress={() => updateStockQuantity(item, -1)}
              disabled={updatingIds.includes(item.id) || (Number(item.quantity) || 0) <= 0}
            >
              {updatingIds.includes(item.id) ? (
                <ActivityIndicator size="small" color="#000" />
              ) : (
                <Text style={styles.quantityButtonText}>-</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.quantityButton, updatingIds.includes(item.id) && styles.quantityButtonDisabled]}
              onPress={() => updateStockQuantity(item, 1)}
              disabled={updatingIds.includes(item.id)}
            >
              {updatingIds.includes(item.id) ? (
                <ActivityIndicator size="small" color="#000" />
              ) : (
                <Text style={styles.quantityButtonText}>+</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={24} color={theme.colors.textSecondary} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mon Stock</Text>
        <View style={styles.searchContainer}>
          <MaterialCommunityIcons name="magnify" size={20} color={theme.colors.textSecondary} style={styles.searchIcon} />
          <TextInput 
            style={styles.searchInput}
            placeholder="Rechercher un médicament..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <View style={styles.filtersWrapper}>
           <FlatList 
              horizontal
              showsHorizontalScrollIndicator={false}
              data={filters}
              keyExtractor={item => item}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={[styles.filterChip, activeFilter === item && styles.filterChipActive]}
                  onPress={() => setActiveFilter(item)}
                >
                  <Text style={[styles.filterChipText, activeFilter === item && styles.filterChipTextActive]}>{item}</Text>
                </TouchableOpacity>
              )}
           />
        </View>
      </View>

      <FlatList 
        data={filteredStock}
        keyExtractor={item => item.id.toString()}
        renderItem={renderStockItem}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchStock} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="package-variant" size={64} color={theme.colors.border} />
            <Text style={styles.emptyText}>Aucun médicament trouvé.</Text>
          </View>
        }
      />

      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AddMedicine')}>
        <MaterialCommunityIcons name="plus" size={30} color={theme.colors.background} />
      </TouchableOpacity>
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
    marginBottom: theme.spacing.md,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.medium,
    paddingHorizontal: theme.spacing.md,
    height: 48,
    marginBottom: theme.spacing.md,
  },
  searchIcon: {
    marginRight: theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    color: theme.colors.textPrimary,
  },
  filtersWrapper: {
    marginBottom: theme.spacing.xs,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: 8,
    backgroundColor: theme.colors.background,
  },
  filterChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterChipText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.sizes.body,
    fontWeight: theme.typography.weights.medium,
  },
  filterChipTextActive: {
    color: theme.colors.background,
    fontWeight: theme.typography.weights.semiBold,
  },
  listContent: {
    padding: theme.spacing.lg,
    paddingBottom: 100, // For FAB
  },
  card: {
    flexDirection: 'row',
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: theme.borderRadius.small,
    backgroundColor: theme.colors.lightPrimary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: theme.typography.sizes.bodyLarge,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
  },
  cardSubtitle: {
    fontSize: theme.typography.sizes.caption,
    color: theme.colors.textSecondary,
    marginBottom: 6,
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.small,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: theme.typography.weights.bold,
  },
  quantityButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.sm,
    borderWidth: 1,
    borderColor: '#000',
    backgroundColor: 'transparent',
  },
  quantityButtonDisabled: {
    opacity: 0.5,
  },
  quantityButtonText: {
    color: '#000',
    fontSize: theme.typography.sizes.bodyLarge,
    fontWeight: theme.typography.weights.bold,
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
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
  }
});
