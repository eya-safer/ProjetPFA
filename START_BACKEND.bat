@echo off
REM Start the Spring Boot backend against local PostgreSQL.
echo ===============================================
echo Starting Backend (Spring Boot)
echo Database: jdbc:postgresql://localhost:5432/prescription_db
echo ===============================================
cd back
mvnw.cmd spring-boot:run
pause
