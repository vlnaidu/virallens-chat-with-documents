# Publish this project to GitHub

The source snapshot is prepared for Git. Create an **empty** GitHub repository named `virallens-chat-with-documents` (do not initialize it with a README, license, or .gitignore), then run these commands from this project folder.

```powershell
 git remote add origin https://github.com/<YOUR-GITHUB-USERNAME>/virallens-chat-with-documents.git
 git branch -M main
 git push -u origin main
```

If you downloaded the ZIP and it does not contain the `.git` directory, initialize Git and make your own truthful first snapshot commit before adding the remote:

```powershell
 git init
 git add .
 git status
 git commit -m "Initial ViralLens application snapshot"
 git branch -M main
 git remote add origin https://github.com/<YOUR-GITHUB-USERNAME>/virallens-chat-with-documents.git
 git push -u origin main
```

Before committing, inspect `git status` and confirm that `.env`, local database files, uploaded PDFs, and API keys are not staged. Never paste secrets into source files or GitHub.

For a meaningful development history, make follow-up commits only for changes you actually implement and test. Do not fabricate earlier commits.
