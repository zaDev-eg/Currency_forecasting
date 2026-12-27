# 💰 Currency Forecasting

<p align="center">
  <strong>🚀 Environment Setup & Contribution Guide</strong>
</p>

Welcome to **Currency Forecasting!**

This guide will help you set up the project on your computer, install all required dependencies, and learn how to contribute to the project using GitHub.

Don't worry if you're new to Python, Git, or GitHub — just follow the steps below! 😊

---

## 🌟 About the Project

**VoiceCash** recognizes Egyptian banknotes (1, 5, 10, 20, 50, 100, 200 EGP, including the new 10 and 20) from your camera or a photo, and says the value out loud. 🔊

| Part | Tools |
|---|---|
| 🖥️ Frontend | React, Vite |
| ⚙️ Backend | FastAPI, Uvicorn |
| 🧠 Model | PyTorch custom CNN (`artifacts/augmented_model5.pt`), 87.5% test accuracy |

> ⚠️ This is an assistive tool. It does not detect fake banknotes.

---

## 📌 1. Prerequisites

Before getting started, make sure you have these tools installed:

| Tool | Purpose |
|---|---|
| 🐍 Python 3.12.x | Run the project |
| 🌿 Git | Clone and manage the repository |

**Download links:**

- [🐍 Download Python](https://www.python.org/downloads/)
- [🌿 Download Git](https://git-scm.com/downloads)

> ⚠️ **Important:** We recommend using Python 3.12.x across all team members to keep the development environment consistent.

---

## 🍴 2. Fork the Repository

Since team members don't have direct write access to the original repository, each member must create their own copy using GitHub Fork.

1. Visit the original repository:
   [Currency Forecasting — GitHub](https://github.com/zaDev-eg/Currency_forecasting)

2. Click the **Fork** button at the top-right corner.

3. Select your GitHub account as the destination.

4. GitHub will create a copy of the project under your account.

🎉 Now you have your own copy of the project!

> 💡 **Important:** Always clone your own Fork, not the original repository.

---

## 📥 3. Clone Your Fork

Open your terminal and copy the HTTPS URL of your Fork from GitHub:

Go to your Fork → Click **Code** → Copy the HTTPS URL.

Then run:

```bash
git clone https://github.com/YOUR_GITHUB_USERNAME/Currency_forecasting.git
```

Replace `YOUR_GITHUB_USERNAME` with your GitHub username.

Move into the project directory:

```bash
cd Currency_forecasting
```

🎉 Great! You now have the project on your computer.

---

## 🛠️ 4. Create a Virtual Environment

A **Virtual Environment** keeps the project's libraries separate from other Python projects on your computer.

This helps avoid dependency conflicts and keeps everything organized.

Choose the command according to your operating system:

### 🪟 Windows

```powershell
py -3.12 -m venv .venv
```

### 🍎 macOS / 🐧 Linux

```bash
python3.12 -m venv .venv
```

---

## ⚡ 5. Activate the Virtual Environment

After creating the environment, you need to activate it before installing the project dependencies.

### 🪟 Windows — PowerShell

```powershell
.venv\Scripts\Activate.ps1
```

### 🪟 Windows — Command Prompt (CMD)

```cmd
.venv\Scripts\activate.bat
```

### 🍎 macOS / 🐧 Linux

```bash
source .venv/bin/activate
```

✅ **How do you know it worked?**

You should see `(.venv)` at the beginning of your terminal line.

---

## 📦 6. Upgrade pip

Before installing the libraries, let's make sure `pip` is up to date.

Run:

```bash
python -m pip install --upgrade pip
```

---

## 🚀 7. Install Project Dependencies

All required libraries are listed in the `requirements.txt` file, so you don't need to install them one by one.

Simply run:

```bash
python -m pip install -r requirements.txt
```

⏳ Wait until the installation finishes. It may take a few minutes depending on your internet connection and computer.

---

## 🔍 8. Verify the Installation

Let's make sure the main libraries were installed successfully.

Run this command:

```bash
python -c "import torch, torchvision, cv2, streamlit, numpy, pandas; print('All libraries installed successfully!')"
```

If you see:

```text
All libraries installed successfully!
```

🎉 Everything is working!

You can also check your PyTorch version and CUDA availability:

```bash
python -c "import torch; print('PyTorch:', torch.__version__); print('CUDA available:', torch.cuda.is_available())"
```

💡 **Note:** `CUDA available: False` is normal if your computer does not have a supported NVIDIA GPU. PyTorch can still run using the CPU.

---

## ▶️ Run the Application

You need **two terminals**, plus **Node.js 18+** ([download](https://nodejs.org)).

### ⚙️ Terminal 1: Backend (from the project folder)

```bash
source .venv/bin/activate          # Windows: .venv\Scripts\Activate.ps1
python -m uvicorn api.main:app --port 8000
```

Check it:

```bash
curl http://127.0.0.1:8000/api/health
```

✅ You should see `"model_loaded":true`.

### 🖥️ Terminal 2: Frontend

```bash
cd frontend
rm -rf node_modules    # Windows PowerShell: Remove-Item -Recurse -Force node_modules
npm ci
npm run dev
```

The first two commands after `cd` are only needed once. 🎉 Then open http://localhost:5173

---

## 🌿 9. Create a Branch Before Working

Before making any changes, create a separate Branch for your task.

This keeps your work organized and makes it easier to review contributions.

For example:

```bash
git checkout -b feature/data-preprocessing
```

You can choose a branch name that describes your task.

Examples:

- `feature/model-training`
- `feature/data-preprocessing`
- `feature/streamlit-interface`
- `fix/data-loading`

> ⚠️ Avoid working directly on the `main` branch. Use a separate Branch for each task.

---

## 📤 10. Push Your Changes to Your Fork

After finishing your work, save your changes using Git:

```bash
git add .
git commit -m "Add data preprocessing"
```

Then push your Branch to your own GitHub Fork:

```bash
git push -u origin feature/data-preprocessing
```

Replace `feature/data-preprocessing` with the name of your actual Branch.

---

## 🔁 11. Create a Pull Request

Once your changes are pushed:

1. Open your Fork on GitHub.
2. You may see a **Compare & pull request** button. Click it.
3. Make sure the Pull Request is targeting the original repository:
   - **Base repository:** `zaDev-eg/Currency_forecasting`
   - **Base branch:** `main`
   - **Head repository:** Your own Fork
   - **Compare branch:** Your working Branch
4. Add a clear title and description.
5. Click **Create pull request**.

🎯 Your contribution is now submitted!

The repository owner will review your changes and decide whether to merge them into the original repository.

---

## 🔄 12. Keep Your Fork Updated

Sometimes the original repository gets new changes from other team members.

Since your Fork is an independent copy, these changes will not appear automatically.

To get these updates, first connect your local project to the original repository:

```bash
git remote add upstream https://github.com/zaDev-eg/Currency_forecasting.git
```

You only need to run this command once.

Check your remote repositories:

```bash
git remote -v
```

To download the latest changes from the original repository:

```bash
git fetch upstream
```

Update your local `main` branch:

```bash
git checkout main
git merge upstream/main
```

Finally, update your own Fork on GitHub:

```bash
git push origin main
```

### Update Your Working Branch

If you already have a feature branch and want to include the latest updates from `main`, run:

```bash
git checkout feature/your-task-name
git merge main
```

Replace `feature/your-task-name` with your actual branch name.

💡 **Important Notes:**
- You only need to configure `upstream` once.
- Always update your local `main` branch before starting a new task.
- Keep your working branches synchronized with `main` to reduce merge conflicts.
- You do not need to create a new Fork to receive updates from the original repository.

💡 This helps keep your Fork synchronized with the original repository.

---

## 🧰 13. Troubleshooting

Having a problem? Here are some common solutions.

### ❌ `No module named fastapi` or `uvicorn`

Activate the environment, then run `python -m pip install -r requirements.txt`.

### ❌ `ECONNREFUSED 127.0.0.1:8000`

The backend is not running. Start Terminal 1.

### ❌ `503 Service Unavailable` on upload

The model did not load. Open `/api/health` and read `model_error`.

### ❌ `Address already in use` (port 8000)

On macOS / Linux, find the old process with `lsof -i :8000`, then stop it with `kill PID`.

### ❌ Vite or esbuild errors

Delete `frontend/node_modules`, then run `npm ci` again.

### ❌ Camera does not open

Use `http://localhost:5173` or an HTTPS link, and allow camera access. A plain `http://192.168...` address will not work.

### ❌ PowerShell blocks activation

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

### ❌ Python 3.12 is not found

Make sure Python 3.12 is installed correctly.

**Windows:**

```powershell
py --list
```

**macOS / Linux:**

```bash
python3.12 --version
```

### ❌ Requirements file not found

Make sure you are inside the project directory:

```bash
cd Currency_forecasting
```

Then try installing the dependencies again.

### ❌ Virtual environment activation failed

Make sure you created the virtual environment successfully and that you're using the correct activation command for your operating system.

### ❌ PyTorch installation failed

First, upgrade pip:

```bash
python -m pip install --upgrade pip
```

Then try installing PyTorch separately:

```bash
python -m pip install torch torchvision
```

If the problem continues, visit the official PyTorch installation page to get the appropriate command for your operating system and hardware:

🔗 [PyTorch — Get Started](https://pytorch.org/get-started/locally/)

---

## 💡 14. Important Notes

A few things to keep in mind while working on the project:

- ✅ Always activate your virtual environment before working on the project.
- ✅ Use the same Python version (3.12.x) across all team members.
- ❌ Never upload the `.venv` folder to GitHub.
- ❌ Never upload sensitive local files such as `.env`.
- ✅ Always install dependencies using the shared `requirements.txt` file.
- ✅ Create a separate Branch for each task.
- ✅ Push your changes to your own Fork.
- ✅ Submit a Pull Request to contribute to the original repository.

---

<p align="center">
  <strong>🎯 You're All Set!</strong>
  <br>
  Your development environment is ready.
  <br>
  Happy Coding! 💻🔥
</p>

<p align="center">
  <a href="https://github.com/zaDev-eg/Currency_forecasting">⭐ Visit the Original GitHub Repository</a>
</p>
