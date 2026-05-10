# Demarrage local sans Docker

Le projet fonctionne avec 4 parties locales:

- PostgreSQL local: `localhost:5432`, base `prescription_db`
- Service IA FastAPI: `http://localhost:8000`
- Backend Spring Boot: `http://localhost:8080`
- Frontend Expo: lance avec `npm start` dans `front2`

## 1. Base de donnees

Installez PostgreSQL localement, puis creez la base:

```sql
CREATE DATABASE prescription_db;
```

La configuration par defaut du backend est:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/prescription_db
spring.datasource.username=postgres
spring.datasource.password=123456
```

Vous pouvez surcharger avec `DB_URL`, `DB_USER` et `DB_PASSWORD`.

## 2. Lancement automatique

Depuis la racine du projet:

```powershell
.\START_ALL.ps1
```

Le script ouvre trois terminaux: IA, backend et frontend.

## 3. Lancement manuel

Terminal 1:

```bash
cd ai-service
python -m pip install -r requirements.txt
python app.py
```

Terminal 2:

```bash
cd back
mvnw.cmd spring-boot:run
```

Terminal 3:

```bash
cd front2
npm start
```

## 4. Front mobile

Par defaut:

- Web et iOS simulator: `http://localhost:8080/api`
- Android emulator: `http://10.0.2.2:8080/api`

Pour un telephone physique sur le meme Wi-Fi, lancez Expo avec l'IP de votre PC:

```powershell
$env:EXPO_PUBLIC_API_URL="http://VOTRE_IP_PC:8080/api"
npm start
```

## 5. Verification

```bash
python check_services.py
```
