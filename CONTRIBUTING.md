# Taking part in Sprint Zero

You’re joining the team that maintains ServiceDesk, a fictional internal support desk. You have **24 hours from the start time in your invitation** to submit. We recommend **about four hours of active work**.

Choose as many issues as you think you can do well in that time. One to three well-chosen changes that you can explain and demonstrate are a complete submission. We assess the quality of your investigation, decisions and verification.

## 1. Set up your private repository

Work in a private repository on your own GitHub account. Please don’t fork this repository or make your work public: other candidates take the same assessment.

1. On GitHub, create a new **private**, empty repository on your account (no README, licence or `.gitignore`).
2. Clone this repository and push it to yours:

   ```sh
   git clone https://github.com/AR-Experts-LTD/engineering-sprint-zero.git sprint-zero
   cd sprint-zero
   git remote rename origin upstream
   git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
   git push -u origin main
   ```

3. In your repository’s **Settings → Collaborators**, add the reviewer named in your invitation.

Keep the history you cloned. Reviewers compare your work against the commit you started from.

Follow the [README](README.md) to run the seeded app. Try a workflow as an employee and then as an agent.

## 2. Choose your scope

Pick an issue from the [public issue backlog](https://github.com/AR-Experts-LTD/engineering-sprint-zero/issues), narrow a larger issue to a useful slice, or propose an improvement of your own. Note what you observed and why the scope is worth your time.

## 3. Make a change a reviewer can follow

Create a branch from `main` in your repository. Capture the original behaviour, decide what success looks like, and make a focused change. Check the result through the relevant user journey and run the appropriate tests. Record the commands and their outcomes, including any check you couldn’t run.

Open a pull request from your branch into `main` **in your own repository**, and leave it open for review. Link the public issue URL, or describe your own proposal. In the PR, explain:

- what you observed
- why you chose that scope
- one approach you considered and why you did or didn’t take it
- how you checked the result

A few sentences are enough for a small fix. For a design issue, walk through one trade-off and one failure scenario.

## 4. Using AI

AI assistance is encouraged and optional. You own the submitted change and should be able to explain, modify and debug it.

If you use AI, add a short, relevant excerpt to `submission/ai-log.md` and commit it to `main` in your repository. Show one suggestion you accepted, changed or rejected, and how you checked it. Mark redactions. Remove secrets, tokens, personal information, identifying paths and unrelated conversation. Use only the fictional assessment data.

If you work without AI, say so in `submission/SUBMISSION.md` and briefly describe one decision you verified yourself.

## 5. Submit by the deadline

All deliverables live in your repository. Before the deadline:

1. Complete [`submission/SUBMISSION.md`](submission/SUBMISSION.md) and commit it, with any `submission/ai-log.md`, directly to `main` in your repository. Keep these files out of your change branches so each PR shows only its change. `SUBMISSION.md` lists your PRs, your demo video link and your AI excerpt or no-AI note.
2. Record a short demo video showing the original behaviour, your change and one check. For a design issue, walk through the proposal and one failure scenario. A few minutes is enough. Host it anywhere your reviewer can open without requesting access, and put the link in `SUBMISSION.md`.
3. Push your branches and leave your PRs open.
4. Reply to your invitation email with your repository URL.

Make sure your reviewer can open the repository and the video. Review discussion happens at the follow-up interview. You can stop once you’ve submitted.
