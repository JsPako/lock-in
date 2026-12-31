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

async function loadSettings() {
    const data = await browser.storage.local.get("settings");

    const s = { ...DEFAULTS, ...data.settings };

    document.getElementById("websites").value = s.websites.join("\n");
    document.getElementById("limit").value = s.limitMinutes;
    document.getElementById("phrase").value = s.phrase;
    document.getElementById("enabled").checked = s.enabled;
    document.getElementById("start").value = s.startTime;
    document.getElementById("end").value = s.endTime;
    document.getElementById("cutoff").value = s.reminderCutoff;

    document.querySelectorAll(".days input").forEach(day => {
        day.checked = s.activeDays.includes(Number(day.value));
    });
}

async function saveSettings() {
    const settings = {
        websites: document.getElementById("websites").value
            .split("\n")
            .map(s => s.trim())
            .filter(Boolean),
        limitMinutes: Number(document.getElementById("limit").value),
        phrase: document.getElementById("phrase").value,
        enabled: document.getElementById("enabled").checked,

        startTime: document.getElementById("start").value,
        endTime: document.getElementById("end").value,
        reminderCutoff: document.getElementById("cutoff").value,

        activeDays: Array.from(
            document.querySelectorAll(".days input:checked")
        ).map(day => Number(day.value))
    };

    if (!settings.websites.length || !settings.phrase.trim() ||
        !settings.startTime || !settings.endTime || !settings.reminderCutoff ||
        !settings.activeDays.length ||
        !Number.isFinite(settings.limitMinutes) || settings.limitMinutes < 1) {
        alert("Please complete all settings correctly.");
        return;
    }

    await browser.storage.local.set({ settings });

    document.getElementById("status").textContent = "Settings saved!";
    setTimeout(() => {
        document.getElementById("status").textContent = "";
    }, 2500);
}

document.getElementById("save").addEventListener("click", saveSettings);

loadSettings();
