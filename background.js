const DEFAULTS = {
    websites: ["youtube.com"],
    limitMinutes: 60,
    phrase: "I'm going to start living!",
    enabled: true
};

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

async function scheduleReminder() {
    await browser.alarms.create("random-reminder",
        { delayInMinutes: 1 + Math.random() * 30 });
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

    if (s.enabled && host && tracked(host, s.websites)) usage.seconds += 1;

    if (s.enabled && !usage.triggered && usage.seconds >= s.limitMinutes * 60) {
        usage.triggered = true;
        await scheduleReminder();
    }

    await browser.storage.local.set({ usage });
}
