#!/bin/bash
# Deployment script for the web-based OpenCV face recognition app to GitHub Pages

# Build or prepare the www folder if needed (assuming static files are ready)

# Check if git is initialized
if [ ! -d ".git" ]; then
  echo "Git repository not found. Please initialize git first."
  exit 1
fi

# Add all changes
git add www/

# Commit changes
git commit -m "Deploy updated OpenCV face recognition web app"

# Push to the gh-pages branch
git subtree push --prefix www origin gh-pages

echo "Deployment to GitHub Pages completed. Your app should be live shortly at https://astral0908.github.io/arias-app/"
