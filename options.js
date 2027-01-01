// The defaults here mirror the ones in background.js, kept in sync so the page shows what is actually enforced on first run
const defaults = {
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

    twiceDaily: false,
    secondTime: "19:00",

    enabled: true
};

// Pulls the saved settings from storage and fills the form, falling back to the defaults for anything missing
async function loadSettings() {
    const data = await browser.storage.local.get("settings");

    const s = {
        ...defaults,
        ...data.settings
    };

    document.getElementById("websites").value =
    s.websites.join("\n");

    document.getElementById("limit").value =
    s.limitMinutes;

    document.getElementById("start").value =
    s.startTime;

    document.getElementById("end").value =
    s.endTime;

    document.getElementById("cutoff").value =
    s.reminderCutoff;

    document.getElementById("phrase").value =
    s.phrase;

    document.getElementById("enabled").checked =
    s.enabled;

    document.getElementById("twice").checked =
    s.twiceDaily;

    document.getElementById("second").value =
    s.secondTime;

    document.querySelectorAll(".days input").forEach(day => {
        day.checked = s.activeDays.includes(
            Number(day.value)
        );
    });
}

// Turns a "HH:MM" value into minutes since midnight so the times can be compared as plain numbers
function minutes(value) {
    const [h, m] = value.split(":").map(Number);
    return h * 60 + m;
}

async function saveSettings() {
    const settings = {
        websites: document.getElementById("websites")
        .value
        .split("\n")
        .map(s => s.trim())
        .filter(Boolean),

        limitMinutes: Number(
            document.getElementById("limit").value
        ),

        startTime: document.getElementById("start").value,

        endTime: document.getElementById("end").value,

        reminderCutoff: document.getElementById("cutoff").value,

        phrase: document.getElementById("phrase").value,

        enabled: document.getElementById("enabled").checked,

        twiceDaily: document.getElementById("twice").checked,

        secondTime: document.getElementById("second").value,

        activeDays: Array.from(
            document.querySelectorAll(".days input:checked")
        ).map(day => Number(day.value))
    };

    // If statement for checking everything was filled in correct before saving, with safe checks for the numbers and the empty fields
    if (
        !settings.websites.length ||
        !settings.phrase.trim() ||
        !settings.startTime ||
        !settings.endTime ||
        !settings.reminderCutoff ||
        !Number.isFinite(settings.limitMinutes) ||
        settings.limitMinutes < 1 ||
        settings.limitMinutes > 1440 ||
        !settings.activeDays.length
    ) {
        alert("Please complete all settings correctly.");
        return;
    }

    if (
        minutes(settings.startTime) >=
        minutes(settings.endTime)
    ) {
        alert("The stop time must be later than the start time.");
        return;
    }

    // The second reminder has to be at midday or later, mornings are for the first one
    if (
        !(settings.secondTime && minutes(settings.secondTime) >= 720)
    ) {
        alert("The second reminder must be at 12:00 or later.");
        return;
    }

    await browser.storage.local.set({
        settings
    });

    document.getElementById("status").textContent =
    "Settings saved!";

        setTimeout(() => {
            document.getElementById("status").textContent = "";
        }, 2500);
}

document.getElementById("save").addEventListener(
    "click",
    saveSettings
);

loadSettings();

// A morning time typed into the box is moved up to 12:00
document.getElementById("second").addEventListener("blur", event => {
    const value = event.target.value;

    if (value && minutes(value) < 720) {
        event.target.value = "12:00";
    }
});
