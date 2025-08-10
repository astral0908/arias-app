@echo off
REM Deployment script for the web-based OpenCV face recognition app to GitHub Pages on Windows

REM Check if git is initialized
git rev-parse --is-inside-work-tree >nul 2>&1
IF ERRORLEVEL 1 (
    echo Git repository not found. Please initialize git first.
    exit /b 1
)

REM Add all changes
git add www/

REM Commit changes
git commit -m "Deploy updated OpenCV face recognition web app"

REM Push to the gh-pages branch using subtree
git subtree push --prefix www origin gh-pages

echo Deployment to GitHub Pages completed. Your app should be live shortly at https://astral0908.github.io/arias-app/
pause
