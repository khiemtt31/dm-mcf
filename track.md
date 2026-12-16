# Create applications
npm create vite@latest host-shell -- --template react-ts
npm create vite@latest mfe-catalog -- --template react-ts
npm create vite@latest mfe-cart -- --template react-ts

# Install packages with npm install
---

# 1. Start Docker Engine in WSL2 (if not already running)
sudo service docker start

# 2. Switch to dev branch (where latest code & CI were pushed)
cd ~/dm-mcf
git checkout dev
git pull origin dev

# 3. Build and run all 3 MFE containers
docker compose up --build -d

# 4. Verify all 3 containers are up
docker compose ps

# 5. Live fault-isolation demo commands (open http://localhost:3000 in Windows browser)
docker stop mfe-cart
docker start mfe-cart

# 6. Cleanup when finished
docker compose down
```[cite: 1]
    