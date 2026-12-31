function formatTime(total) {
    const s = Math.floor(total);
    return `${Math.floor(s / 60)} min ${s} sec`;
}

async function update() {
    const { usage, settings } = await browser.storage.local.get(["usage", "settings"]);
    document.getElementById("usage").textContent =
        `${formatTime(usage?.seconds || 0)} / ${settings?.limitMinutes || 60} min`;
}
update();
