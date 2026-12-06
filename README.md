<div align="center">
  <img src="https://img.shields.io/badge/Status-Active-brightgreen?style=for-the-badge" alt="Status" />
  <img src="https://img.shields.io/badge/Made_with-React_&_Vite-61DAFB?style=for-the-badge&logo=react" alt="React" />
  <img src="https://img.shields.io/badge/CSS-Claymorphism-FFB6C1?style=for-the-badge" alt="Design" />
  <br />
  <br />
  <h1>🌸 What's Her Mood? 🌸</h1>
  <p><h3><em>Solving every man's ultimate mystery: "What mood is my girlfriend in today?"</em></h3></p>
  <br />
  <img src="./dashbaord-screenshot.png" alt="Dashboard Screenshot" width="800" style="border-radius: 20px; box-shadow: 0px 4px 12px rgba(0,0,0,0.1);"/>
</div>

---

## 🤔 The Problem

Let's be real. Navigating a relationship can sometimes feel like walking through a minefield blindfolded. One week she’s incredibly happy and motivated, the next she’s easily frustrated, and by the weekend she's overwhelmed with love and affection. 

For ages, men have struggled to predict these shifts. But it's not magic—it's biology! The intricate balance of estrogen, progesterone, and menstrual cycle phases deeply impact emotional states, energy levels, and libido. We needed a tool to decipher this mystery.

## 💡 The Solution

**"What's Her Mood?"** is a **Light Claymorphism** web app that works on your phone and laptop. Log her period dates, and it predicts her current phase (Menstrual, Follicular, Ovulation or Luteal), when the next period is likely, and what that usually means, in plain language.

- **Is she likely feeling low energy today?** (Bring chocolate & give extra care)
- **Is she highly motivated?** (Plan an activity)
- **Is she in her ovulation phase?** (Expect high affection and libido)

---

## ✨ Features

- 👯 **Multiple profiles**: each with her own emoji, colour, history and predictions. The home screen shows everyone's current phase at a glance.
- ☁️ **Synced everywhere**: sign in with Google or email; data lives in Firebase and is private to your account.
- 📱 **Installs like an app on iPhone**: Safari → Share → Add to Home Screen.
- 🩸 **One-tap logging**: "Period started today" / "Period ended today", plus full edit and delete of past entries.
- 🎯 **Predictions with honest ranges**: "Dec 12, likely Dec 9–15", narrowing as it learns.
- 💭 **Her real mood pattern**: log moods and symptoms; the app shows what *she* typically feels in each phase, not just generic tips.
- 🗓️ **3-month calendar**: past days use her actual logged cycles; future days are marked as predicted.
- 💾 **Backup**: export and import everything as a JSON file.

---

## 🧠 The Brains: how predictions work

Since v2 the engine (`src/utils/engine.js`) is a small Bayesian model built on published research:

1. **Starts from real-world averages, then learns her.** With little data it leans on statistics from 612,613 cycles ([Bull et al., 2019, *npj Digital Medicine*](https://pmc.ncbi.nlm.nih.gov/articles/PMC6710244)): 29.3 ± 5.2 day cycles. Each logged cycle shifts the estimate toward her own rhythm, and the app shows how personalised it is.
2. **Spots forgotten logs.** A gap of about twice her usual cycle is treated as a missed entry, not one huge cycle ([Li, Urteaga, Elhadad et al., 2021](https://arxiv.org/abs/2102.12439)).
3. **Recency-weighted, but not jumpy.** Recent cycles count more (half-life of 6 cycles), so one odd month doesn't throw everything off.
4. **Uncertainty ranges.** Each prediction comes with an 80% window that widens for months further ahead.
5. **Ovulation counted back from the next period** (about 13 days), because the luteal phase is the most stable part of the cycle ([Fehring et al., 2006](https://pubmed.ncbi.nlm.nih.gov/16700687/)).

Mood research is mixed: a systematic review found no single premenstrual mood pattern that fits everyone ([Romans et al., 2012](https://pubmed.ncbi.nlm.nih.gov/23036262/)). That's why the app learns her own pattern from your mood logs.

> ⚠️ Calendar-based predictions can't confirm ovulation. **Never use this for birth control.**

---

## 🚀 Run it

**Live (free):** see [DEPLOY.md](DEPLOY.md) to set up Firebase + Vercel in about 15 minutes.

**Locally:**

```bash
git clone https://github.com/theatharvagai/whats-her-mood.git
cd whats-her-mood
npm install
npm run dev      # without .env.local it runs in local mode (data stays in the browser)
npm test         # prediction engine tests
```

<div align="center">
  <br>
  <p><em>Never be caught off guard again. Be the supportive, understanding partner you are meant to be! ❤️</em></p>
</div>
