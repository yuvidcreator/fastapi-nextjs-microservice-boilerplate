#!/bin/bash

set -e  # Exit on any error

# sudo chown -R $USER:$USER .
# sudo chown -R $USER:$USER .*


find . \( -name "__pycache__" -o -name "*.pyc" \) -exec rm -rf {} +


# # clean.py
# import shutil
# import os

# for root, dirs, files in os.walk("."):
#     if "__pycache__" in dirs:
#         pycache_dir = os.path.join(root, "__pycache__")
#         print(f"Removing directory: {pycache_dir}")
#         shutil.rmtree(pycache_dir)
