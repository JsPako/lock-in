// Shows how much of the daily limit has been used, as a bar that refreshes every second

// Splits the raw seconds into hours and minutes for display, the hour part is left out when it is under an hour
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
    const data = await browser.storage.local.get([
        "usage",
        "settings",
        "lastSample"
    ]);

    const settings = data.settings || {};

    const now = new Date();

    const date = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0")
    ].join("-");

    let seconds =
    data.usage?.date === date
    ? data.usage.seconds || 0
    : 0;

    // Add the time since the last background check, for display only. Capped at 90s
    // like background.js does, otherwise a stale sample would make the bar jump ahead
    if (data.usage?.date === date && data.lastSample?.counting) {
        seconds += Math.min(
            Math.max(0, (Date.now() - data.lastSample.time) / 1000),
                            90
        );
    }

    const limit = (settings.limitMinutes || 60) * 60;

    const percentage = Math.min(
        (seconds / limit) * 100,
                                100
    );

    document.getElementById("usage").textContent =
    `${formatTime(seconds)} / ${settings.limitMinutes || 60} min`;

    const progress = document.getElementById("progress");

    progress.style.width = `${percentage}%`;

    // If statement for picking the bar colour, it goes green, yellow, orange, then red as the percentage climbs
    let colour;

    if (percentage < 50) {
        colour = "#39b96b";
    } else if (percentage < 80) {
        colour = "#e5b93f";
    } else if (percentage < 100) {
        colour = "#ed873b";
    } else {
        colour = "#e34b4b";
    }

    progress.style.background = colour;

}

update();
setInterval(update, 1000);
