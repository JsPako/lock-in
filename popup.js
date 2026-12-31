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
    const data = await browser.storage.local.get(["usage", "settings", "lastSample"]);
    const { usage, settings } = data;
    // Add the time since the last background check, for display only
    let seconds = usage?.seconds || 0;

    if (data.lastSample?.counting) {
        seconds += Math.min(
            Math.max(0, (Date.now() - data.lastSample.time) / 1000),
            90
        );
    }

    document.getElementById("usage").textContent =
        `${formatTime(seconds)} / ${settings?.limitMinutes || 60} min`;

    const percentage = Math.min(
        (seconds / ((settings?.limitMinutes || 60) * 60)) * 100,
        100
    );
    document.querySelector(".progress").style.width = `${percentage}%`;
}
update();
