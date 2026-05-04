#!/bin/bash
echo "Attempting to push to GitHub..."
git push -f origin main
if [ $? -eq 0 ]; then
    echo "Success! Your code is now on GitHub."
else
    echo "Failed to push. Please check your internet connection."
fi
