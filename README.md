# 💊 DomPharma

> Application mobile intelligente pour la gestion des médicaments à domicile à partir d'ordonnances médicales.

DomPharma permet de **scanner une ordonnance médicale**, d'extraire automatiquement les médicaments prescrits grâce à l'IA, puis de les comparer avec le stock personnel de l'utilisateur.

## ✨ Fonctionnalités

- 📷 Analyse d'ordonnances par IA
- 🤖 Extraction automatique des médicaments
- 💊 Gestion du stock personnel
- 🔎 Comparaison ordonnance / stock
- ⚠️ Détection des médicaments proches de l'expiration
- 📋 Historique des ordonnances analysées
- 🔐 Authentification avec JWT

## 🧠 Intelligence artificielle

Le système utilise **Qwen2-VL-2B-Instruct**, fine-tuné avec **LoRA**, afin d'extraire les informations des ordonnances sous forme structurée.

Le modèle a été entraîné sur un dataset de **350 ordonnances**, avec une répartition de **80 % pour l'entraînement** et **20 % pour la validation**.

## 🏗️ Architecture

```text
React Native
     │
     ▼
Spring Boot ───────► PostgreSQL
     │
     ▼
  FastAPI
     │
     ▼
Qwen2-VL-2B + LoRA
```

## 🛠️ Technologies

- **Frontend :** React Native
- **Backend :** Spring Boot / Java
- **IA :** Python / FastAPI / Qwen2-VL-2B / LoRA
- **Base de données :** PostgreSQL
- **Authentification :** JWT

## 📸 Screenshots
<img width="1670" height="1435" alt="dompharma_captures" src="https://github.com/user-attachments/assets/9fab5520-6c56-4cd8-bb6a-5ae5bbc93be7" />

 

## 🎓 Projet académique

**Projet de Fin d'Année — Formation d'Ingénieurs en Génie Logiciel**

**Eya Safer**  
**ISIMG — Université de Gabès**  
**Année universitaire : 2025/2026**
