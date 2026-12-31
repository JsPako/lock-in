let overlay = null;

function showReminder(settings) {
    if (overlay) return;

    const phrase = settings.phrase || "I'm going to start living!";

    overlay = document.createElement("div");

    Object.assign(overlay.style, {
        position: "fixed",
        inset: "0",
        zIndex: "2147483647",
        background: "rgba(0,0,0,0.8)",
        color: "#fff",
        fontFamily: "Arial"
    });

    const text = document.createElement("p");
    text.textContent = phrase;

    const input = document.createElement("input");

    input.addEventListener("input", async () => {
        if (input.value === phrase) {
            await browser.storage.local.set({ blocked: false });
            removeReminder();
        }
    });

    overlay.append(text, input);
    document.documentElement.appendChild(overlay);
}

function removeReminder() {
    overlay?.remove();
    overlay = null;
}

async function checkBlocked() {
    const { blocked, settings } = await browser.storage.local.get(["blocked", "settings"]);

    if (blocked) {
        showReminder(settings || {});
    } else {
        removeReminder();
    }
}

checkBlocked();

browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && (changes.blocked || changes.settings)) {
        checkBlocked();
    }
});
