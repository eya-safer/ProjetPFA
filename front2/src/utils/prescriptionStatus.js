import { theme } from '../theme/Theme';

export function getPrescriptionStatusMeta(item) {
  if (item?.stockStatus === 'IN_STOCK') {
    return {
      label: 'En stock',
      color: theme.colors.success,
    };
  }

  if (item?.stockStatus === 'PARTIAL') {
    return {
      label: 'Stock partiel',
      color: theme.colors.warning,
    };
  }

  return {
    label: "N'existe pas",
    color: theme.colors.danger,
  };
}

export function getRequiredQuantity(item) {
  return (item?.frequence_par_jour || 0) * (item?.nombre_de_jours || 0);
}
