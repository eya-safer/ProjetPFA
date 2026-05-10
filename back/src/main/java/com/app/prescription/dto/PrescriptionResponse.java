// PrescriptionResponse.java
package com.app.prescription.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import java.util.List;

@Data
public class PrescriptionResponse {

    private List<MedicineDto> medicines;
    private Long prescriptionId;
    private String imageUrl;

    @Data
    public static class MedicineDto {

        @JsonProperty("nom")
        private String name;

        @JsonProperty("frequence_par_jour")
        private Integer frequenceParJour;

        @JsonProperty("nombre_de_jours")
        private Integer nombreDeJours;

        // Calculé côté back, pas retourné par l'AI
        private boolean inStock;

        // Calculé si stock trouvé en BDD
        private Integer quantiteEnStock;
        private Integer quantiteManquante;
        private String stockStatus; // "IN_STOCK", "PARTIAL", "OUT_OF_STOCK"
    }
}