# Push this project to a new GitHub repo

Local git is already set up: initial commit is on branch `main`.

## 1. Create a new repo on GitHub

1. Go to [github.com/new](https://github.com/new).
2. Set **Repository name** (e.g. `copilot-chat-app`).
3. Choose **Public** (or Private).
4. **Do not** add a README, .gitignore, or license (this project already has them).
5. Click **Create repository**.

## 2. Add remote and push

In a terminal, from this folder (`copilot-chat-app`), run (replace `YOUR_USERNAME` and `YOUR_REPO` with your GitHub username and repo name):

```bash
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

Example if your repo is `https://github.com/AshutoshShukla/copilot-chat-app`:

```bash
git remote add origin https://github.com/AshutoshShukla/copilot-chat-app.git
git push -u origin main
```

If GitHub prompts for auth, use a **Personal Access Token** (Settings → Developer settings → Personal access tokens) as the password, or sign in with GitHub CLI/SSH if you have it set up.
