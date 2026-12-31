# LOCK IN

A Firefox extension for people that need to stop wasting time.

It does daily time limits for the sites that eat your time, lockouts at unpredictable times that don't disappear unless you type out a phrase, reminders you can't game because they're random, and usage stats that only ever live in local storage. No account, no telemetry, no sync.

The extension page is: [LOCK IN](https://addons.mozilla.org/en-GB/firefox/addon/lock-in-and-live/).

## How it works

- You list the sites to track (youtube.com, facebook.com, and so on), a daily limit, the hours it applies to, and the days of the week. Matching is by hostname, so subdomains like shorts.youtube.com and other TLDs like youtube.co.uk are covered, but lookalike hosts that merely contain the brand are not.
- Time is only counted while a tracked site is actually the focused tab, inside your active hours, on an active day. Background tabs don't count.
- Hit your limit and a lock box takes over the page. You type an exit phrase (default: "I'm going to start living!") to carry on. The reminder arrives at a random point between whenever you went over and your cutoff time, so it stays a genuine surprise. The longer you sit over the limit, the more likely an early lock becomes.
- Optionally you can get a second, fixed lockout later in the day.
- The popup shows today's usage against your limit, and the options page has all the settings.

## Usage

Install from [addons.mozilla.org](https://addons.mozilla.org/en-GB/firefox/addon/lock-in-and-live/), or load it unpacked:

1. Open `about:debugging` in Firefox.
2. This Firefox -> Load Temporary Add-on.
3. Pick any file in this folder (or load `final/Archive.zip` unpacked via about:debugging).

Then open the extension's settings and set:

- **Websites**: one hostname per line. Subdomains of anything you list are tracked automatically.
- **Limit**: minutes of tracked browsing per day before the lock starts.
- **Active hours**: when the clock runs. Outside these hours, tracked sites are free.
- **Active days**: which days count.
- **Reminder cutoff**: the latest time a lock will arrive. By default the lock is guaranteed by a minute before this.
- **Exit phrase**: what you must type to escape the lock box. Make it one you'll resent typing.
- **Twice daily**: optional fixed second lockout in the evening.

Nothing leaves your machine. All state is in browser.storage.local, and the extension requests no host beyond what it needs to show the lock box.

Git history reconstructed after version 1.7.1.