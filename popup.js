function formatTime(totalSeconds) {
    const seconds = Math.floor(totalSeconds);

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
        return `${hours}h ${minutes} min ${seconds % 60} sec`;
    }

    return `${minutes} min ${seconds % 60} sec`;
}

async function update() {
    const { usage, settings } = await browser.storage.local.get(["usage", "settings"]);
    document.getElementById("usage").textContent =
        `${formatTime(usage?.seconds || 0)} / ${settings?.limitMinutes || 60} min`;

    const percentage = Math.min(
        ((usage?.seconds || 0) / ((settings?.limitMinutes || 60) * 60)) * 100,
        100
    );
    document.querySelector(".progress").style.width = `${percentage}%`;
}
update();
