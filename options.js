const DEFAULTS = {
    websites: ["youtube.com"],
    limitMinutes: 60,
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
}

async function saveSettings() {
    const settings = {
        websites: document.getElementById("websites").value
            .split("\n")
            .map(s => s.trim())
            .filter(Boolean),
        limitMinutes: Number(document.getElementById("limit").value),
        phrase: document.getElementById("phrase").value,
        enabled: document.getElementById("enabled").checked
    };

    if (!settings.websites.length || !settings.phrase.trim() ||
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
