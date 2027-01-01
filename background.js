// Background script that counts how long the tracked sites stay open and decides when the lockout fires.
// The lockout triggers when the following conditions are met:
// 1. The daily usage has passed the time allowance, set as limitMinutes in the settings
// 2. The current time is before the reminder cutoff
// 3. The extension is enabled and today is one of the active days
const DEFAULTS = {
    websites: [
        "youtube.com",
        "facebook.com",
        "instagram.com",
        "tiktok.com"
    ],

    limitMinutes: 60,

    startTime: "08:00",
    endTime: "20:00",
    reminderCutoff: "20:00",

    activeDays: [0, 1, 2, 3, 4, 5, 6],

    phrase: "I'm going to start living!",

    enabled: true,

    twiceDaily: false,
    secondTime: "19:00"
};

const TICK = "usage-tick";
const REMINDER = "random-reminder";

let queue = Promise.resolve();

function today() {
    const d = new Date();

    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0")
    ].join("-");
}

// Turns a "HH:MM" value into minutes since midnight so the times can be compared as plain numbers
function minutes(value) {
    const [h, m] = value.split(":").map(Number);
    return h * 60 + m;
}

// Usage only counts while inside the tracked window: enabled, an active day, and between the start and end times
function scheduled(settings) {
    const d = new Date();

    const current = d.getHours() * 60 + d.getMinutes();

    return (
        settings.enabled &&
        settings.activeDays.includes(d.getDay()) &&
        current >= minutes(settings.startTime) &&
        current < minutes(settings.endTime)
    );
}

function tracked(host, websites) {
    host = host.toLowerCase();

    return websites.some(site => {
        site = site.trim().toLowerCase();

        if (!site) return false;

        // Match exact domain or subdomain (shorts.youtube.com)
        if (host === site || host.endsWith("." + site)) {
            return true;
        }

        // Match the brand on a different TLD (youtube.co.uk),
        // but only as the leading label, so lookalike hosts such as
        // youtube.com.evil.tld are not blocked
        const domain = site.split(".")[0];

        return host === domain || host.startsWith(domain + ".");
    });
}

async function getCurrentHost() {
    try {
        const win = await browser.windows.getLastFocused();

        if (!win.focused) return null;

        const tabs = await browser.tabs.query({
            active: true,
            windowId: win.id
        });

        if (!tabs.length || !tabs[0].url) return null;

        return new URL(tabs[0].url).hostname;
    } catch {
        return null;
    }
}

// The lockout is placed at a random moment between now and the cutoff, so waiting for the clock cannot get you out of it
async function scheduleReminder(settings) {
    const now = new Date();
    const cutoff = new Date(now);

    const [h, m] = settings.reminderCutoff
    .split(":")
    .map(Number);

    cutoff.setHours(h, m, 0, 0);

    if (now >= cutoff) return;

    const remaining = cutoff.getTime() - now.getTime();

    const delay = Math.random() * remaining;

    // Returned so it can be saved: alarms are lost when Firefox closes
    return Date.now() + delay;
}

// Run one tick at a time so two events cannot overwrite each other
function tick() {
    queue = queue.then(runTick).catch(console.error);
    return queue;
}

async function runTick() {
    const data = await browser.storage.local.get([
        "settings",
        "usage",
        "lastSample"
    ]);

    const settings = {
        ...DEFAULTS,
        ...data.settings
    };

    let usage = data.usage || {
        date: today(),
        seconds: 0,
        triggered: false
    };

    // New day: the counter starts again and any block left over from yesterday is lifted
    if (usage.date !== today()) {
        usage = {
            date: today(),
            seconds: 0,
            triggered: false
        };

        await browser.storage.local.set({
            blocked: false
        });

        await browser.alarms.clear(REMINDER);
    }

    const now = Date.now();

    // Kept in storage because the background script is unloaded when idle
    const last = data.lastSample || { time: now, counting: false };

    // Capped at 90 seconds so a long gap (Firefox suspended, machine asleep) cannot credit hours in one tick
    const elapsed = Math.min(
        Math.max(0, (now - last.time) / 1000),
                             90
    );

    // Credit the time since the last tick to what was open then
    if (last.counting) {
        usage.seconds += elapsed;
    }

    const host = await getCurrentHost();

    const win = await browser.windows.getLastFocused()
    .catch(() => null);

    // Only credited while a tracked tab is actually focused and inside the window
    const counting = Boolean(
        win?.focused &&
        host &&
        scheduled(settings) &&
        tracked(host, settings.websites)
    );

    // With two reminders on, the first is before noon, the second is fixed
    const d = new Date();
    const at = value => new Date(d).setHours(0, minutes(value), 0, 0);
    const fixed = at(settings.secondTime);
    let cutoff = settings.reminderCutoff;

    if (settings.twiceDaily && d.getHours() < 12 && minutes(cutoff) > 720) {
        cutoff = "12:00";
    }

    // First time the limit is crossed today: mark it and pick the random lockout time
    if (
        settings.enabled &&
        !usage.triggered &&
        usage.seconds >= settings.limitMinutes * 60
    ) {
        usage.triggered = true;
        usage.triggeredAt = Date.now();

        usage.reminderAt = await scheduleReminder({
            ...settings,
            reminderCutoff: cutoff
        });
    }

    // The longer you stay over the limit, the more likely an early lock. It is an exponential
    // curve, so every extra minute over makes the early lock more likely than the one before
    const over = (usage.seconds - settings.limitMinutes * 60) / 60;
    const clock = new Date();

    if (
        settings.enabled &&
        !usage.locked &&
        last.counting &&
        over > 0 &&
        clock.getHours() * 60 + clock.getMinutes() < minutes(cutoff) &&
        Math.random() < 1 - Math.exp(-0.002 * over * (elapsed / 60))
    ) {
        usage.reminderAt = Date.now();
        await browser.alarms.clear(REMINDER);
    }

    // Over the limit and not yet locked: lock by a minute before the cutoff
    if (settings.enabled && usage.triggered && !usage.locked) {
        const end = new Date();
        end.setHours(0, minutes(cutoff), 0, 0);
        const latest = end.getTime() - 60000;

        if (usage.reminderAt > latest) {
            usage.reminderAt = latest;
            await browser.alarms.clear(REMINDER);
        } else if (!usage.reminderAt) {
            // A past time here (cutoff already passed) locks on the next check
            usage.reminderAt = latest;
            await browser.alarms.clear(REMINDER);
        }
    }

    // Fixed second reminder, only if the limit was reached in the morning
    if (
        settings.enabled &&
        settings.twiceDaily &&
        usage.triggered &&
        !usage.fixedDone &&
        usage.triggeredAt < at("12:00") &&
        Date.now() >= fixed
    ) {
        usage.fixedDone = true;
        usage.locked = true;
        delete usage.reminderAt;
        await browser.alarms.clear(REMINDER);
        await browser.storage.local.set({ blocked: true });
    }

    // Show a due reminder, or restore its alarm after a restart
    if (usage.reminderAt) {
        if (Date.now() >= usage.reminderAt) {
            delete usage.reminderAt;
            usage.locked = true;
            await browser.storage.local.set({ blocked: true });
        } else if (!(await browser.alarms.get(REMINDER))) {
            await browser.alarms.create(REMINDER, {
                when: usage.reminderAt
            });
        }
    }

    await browser.storage.local.set({
        usage,
        lastSample: { time: now, counting }
    });
}

browser.alarms.onAlarm.addListener(async alarm => {
    if (alarm.name === TICK) {
        await tick();
    }

    if (alarm.name === REMINDER) {
        await tick();
    }
});

browser.tabs.onActivated.addListener(() => tick());

browser.tabs.onUpdated.addListener((id, change) => {
    if (change.url) tick();
});

browser.windows.onFocusChanged.addListener(() => tick());

// A stale "counting" sample from the previous session is removed so its time is not credited
browser.runtime.onStartup.addListener(async () => {
    await browser.storage.local.remove("lastSample");

    await browser.alarms.create(TICK, {
        periodInMinutes: 1
    });

    await tick();
});

// Only seeds the defaults on the first install, saved settings are left alone after that
browser.runtime.onInstalled.addListener(async () => {
    const data = await browser.storage.local.get("settings");

    if (!data.settings) {
        await browser.storage.local.set({
            settings: DEFAULTS
        });
    }

    await browser.alarms.create(TICK, {
        periodInMinutes: 1
    });

    await tick();
});

browser.alarms.create(TICK, {
    periodInMinutes: 1
});

tick();
