# Resume des changements locaux

Docker a ete retire de la configuration projet:

- suppression des fichiers `docker-compose*.yml`
- suppression des `Dockerfile` du backend, du frontend et du service IA
- suppression du script de base de donnees Docker/H2

La stack locale est maintenant:

- PostgreSQL local: `jdbc:postgresql://localhost:5432/prescription_db`
- Backend Spring Boot: `http://localhost:8080`
- Service IA FastAPI: `http://localhost:8000`
- Front Expo: `front2`, avec API `http://localhost:8080/api` par defaut

Le frontend accepte aussi `EXPO_PUBLIC_API_URL` pour un telephone physique.
