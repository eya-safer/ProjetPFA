@echo off
REM Start the local FastAPI AI service.
echo ===============================================
echo Starting AI Service (FastAPI)
echo URL: http://localhost:5000
echo ===============================================
cd ai-service
python -m pip install -r requirements.txt
python app.py
pause
