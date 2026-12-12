# Fitly: engagement loop and social growth plan

## 1. The daily loop (built now)

The goal is a reason to open Fitly at every natural break in an Indian family's day, and a reward each time.

| Time (default) | Reminder | Smart text depends on | Opens | Level |
|---|---|---|---|---|
| Wake + 30 min | Good morning, log sleep | streak length | Check-in (sleep) | Light |
| 10:30 | Water | glasses so far vs. time of day | **+1 glass** button | Balanced |
| 13:00 | Lunch thali | rotating plate tips | Food log | Balanced |
| 13:30 | Daily tip | habits; local tip every other day | Check-in | Light |
| Mid-work | Desk break (desk jobs) | none | Today | Balanced |
| 15:30 | Water | glasses so far | **+1 glass** button | Balanced |
| 17:00 | Chai-time snack swap | rotating | Food log | Coach |
| End of work + 15 | Work and sitting hours | none | Check-in (work) | Coach |
| 19:00 (or morning) | Workout / sport | sport from profile, done or not | Check-in (move) | Light |
| 20:15 | Light dinner | rotating | Food log | Coach |
| 21:30 | **Streak guard** | ticks today, streak, next badge | Today | Light |

* The text is chosen **when the notification arrives**, from a snapshot the phone keeps (water, ticks,
  streak, next badge). So a 3 pm reminder never says "0 glasses" when you have had 5.
* Three levels: Light (about 4 a day), Balanced (about 8, the default) and Coach (about 12). This avoids the
  main reason people uninstall: too many notifications.
* Rewards close the loop: +XP chips, confetti, levels, 14 badges (new: *Inspiration* for sharing), a family
  bonus and streak freezes.

## 2. Regional layer (built now)

* Country and state are picked once (time zone pre-fills the country, and "Use my location" finds the
  state). Only state and city are stored.
* Tips are chosen by climate (hot, humid, cold or mixed), staple food (rice, wheat or mixed), fish-eating
  regions, season (summer, monsoon, winter) and festivals (Pujo, Diwali season, Sankranti, Holi, Poila Boishakh).
* West Bengal, Tripura, Assam and Bangladesh are offered Bengali. Hindi-belt states are offered Hindi.
* A family without a state is reminded every third day, through the daily tip, to add one.

## 3. Social sharing (built now)

* Share cards (1080×1080 images) for streaks, levels, perfect days, badges and the weekly report.
* One tap to WhatsApp, Facebook, X, Instagram and WhatsApp Status (through the phone's share sheet),
  copy link or save image.
* Every share links to `/s?...`, a landing page with its own preview image (Open Graph), and a
  "Start your family's plan" button tagged `?ref=share`.
* Privacy: cards show names, streaks, levels and percentages only, never weight or health conditions.

### What to measure next
* Share rate per active user, and clicks on `/s` links.
* Installs from `ref=share`, and whether those users are still active after 7 days.
* Notification open rate by reminder id and level.
* Users who switch to Light or turn reminders off (the fatigue signal).

## 4. Next phase: social profiles and digital exposure

1. **Public profile page (opt-in):** `fitly.app/u/<handle>` shows the avatar, level, current streak, badges
   and the family team name. It never shows health data, and stays off until the user enables it.
2. **Link social accounts (optional):** Instagram, Facebook, YouTube and X handles shown as icons on the
   public profile. Store only handles, never tokens, so no OAuth or app review is needed.
3. **Auto-share moments:** when the user agrees, Fitly offers the share sheet at peak-pride moments: a
   7-, 30- or 100-day streak, level up, or the family's first perfect day.
4. **Family challenges:** a "7-day water challenge" invite link. Friends join with one tap, a small
   leaderboard runs for a week, and a winner card is shared at the end.
5. **Referral rewards:** "Invite 3 families, earn a streak freeze and a gold badge", using the existing
   `ref` parameter.
6. **Community and creators:** a monthly regional challenge (for example a Durga Puja step challenge in
   Bengal), plus a short-video template of the share card for Reels and Shorts.
7. **Play Store app (TWA):** listing it widens reach. Use Android App Links so shared links open the app.

Privacy rules for this phase: everything is opt-in, there is a single "Hide me" switch, children's profiles
are never public, and personal data is never sold or shared with advertisers.
