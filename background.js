const DEFAULTS = {
    websites: ["youtube.com"],
    limitMinutes: 60,

    startTime: "08:00",
    endTime: "20:00",
    reminderCutoff: "20:00",

    activeDays: [0, 1, 2, 3, 4, 5, 6],

    phrase: "I'm going to start living!",
    enabled: true
};

function minutes(value) {
    const [h, m] = value.split(":").map(Number);
    return h * 60 + m;
}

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

function today() {
    const d = new Date();

    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0")
    ].join("-");
}

function tracked(host, websites) {
    host = host.toLowerCase();

    return websites.some(site => {
        site = site.trim().toLowerCase();

        if (!site) return false;

        // Match exact domain or subdomain
        if (host === site || host.endsWith("." + site)) {
            return true;
        }

        // Match domain name across different extensions
        const domain = site.split(".")[0];

        return (
            host === domain ||
            host.startsWith(domain + ".") ||
            host.includes("." + domain + ".")
        );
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

async function scheduleReminder(settings) {
    const cutoff = new Date();

    const [h, m] = settings.reminderCutoff.split(":").map(Number);
    cutoff.setHours(h, m, 0, 0);

    if (Date.now() >= cutoff.getTime()) return;

    // The random delay always ends before the cutoff
    const remaining = cutoff.getTime() - Date.now();

    await browser.alarms.create("random-reminder", {
        delayInMinutes: Math.random() * remaining / 60000
    });
}

setInterval(tick, 1000);

browser.alarms.onAlarm.addListener(async alarm => {
    if (alarm.name === "random-reminder") {
        await browser.storage.local.set({ blocked: true });
        await browser.alarms.clear("random-reminder");
    }
});

async function tick() {
    const { settings, usage: saved } = await browser.storage.local.get(["settings", "usage"]);
    const s = { ...DEFAULTS, ...settings };
    const usage = saved?.date === today() ? saved : { date: today(), seconds: 0 };
    const host = await getCurrentHost();

    if (scheduled(s) && host && tracked(host, s.websites)) usage.seconds += 1;

    if (s.enabled && !usage.triggered && usage.seconds >= s.limitMinutes * 60) {
        usage.triggered = true;
        await scheduleReminder(s);
    }

    await browser.storage.local.set({ usage });
}
