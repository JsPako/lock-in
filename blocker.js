// Content script for the lock box. It watches the blocked flag in storage and puts the box over the page when the limit has been reached.
(async function () {
    let overlay = null;
    let host = null;

    // Checks storage when the page loads and again whenever the flag changes, so the box shows and hides without a reload
    async function checkBlocked() {
        const data = await browser.storage.local.get([
            "blocked",
            "settings"
        ]);

        if (data.blocked) {
            showReminder(data.settings || {});
        } else {
            removeReminder();
        }
    }

    function showReminder(settings) {
        if (overlay) return;

        const phrase = settings.phrase || "I'm going to start living!";

        overlay = document.createElement("div");

        Object.assign(overlay.style, {
            all: "initial",
            position: "fixed",
            inset: "0",
            zIndex: "2147483647",
            background: "rgba(0,0,0,0.65)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: "Arial, sans-serif",
                      margin: "0",
                      padding: "20px",
                      boxSizing: "border-box"
        });

        const container = document.createElement("div");

        Object.assign(container.style, {
            width: "320px",
            maxWidth: "100%",
            padding: "28px",
            background: "#171717",
            borderRadius: "12px",
            color: "#ffffff",
            boxSizing: "border-box",
            boxShadow: "0 10px 40px rgba(0,0,0,0.35)"
        });

        const heading = document.createElement("h1");

        heading.textContent = "REMINDER";

        Object.assign(heading.style, {
            color: "#ffffff",
            fontSize: "24px",
            fontWeight: "600",
            textAlign: "center",
            margin: "0 0 30px 0",
            letterSpacing: "1px"
        });

        const required = document.createElement("div");

        required.textContent = phrase;

        Object.assign(required.style, {
            color: "#929292",
            fontSize: "12px",
            textAlign: "center",
            marginBottom: "10px",
            overflowWrap: "anywhere"
        });

        const input = document.createElement("input");

        input.type = "text";
        input.placeholder = "";
        input.autocomplete = "off";
        input.spellcheck = false;
        input.autocapitalize = "off";

        Object.assign(input.style, {
            width: "100%",
            boxSizing: "border-box",
            padding: "12px",
            background: "#242424",
            border: "1px solid #414141",
            borderRadius: "6px",
            color: "#ffffff",
            fontSize: "14px",
            textAlign: "center",
            outline: "none"
        });

        input.addEventListener("focus", () => {
            input.style.borderColor = "#777777";
        });

        input.addEventListener("blur", () => {
            input.style.borderColor = "#414141";
        });

        input.addEventListener("input", async () => {
            // If statement for detecting if the word phrase was entered correct, with safe checks for the syntax grammar etc.
            if (input.value === phrase) {
                input.disabled = true;

                await browser.storage.local.set({
                    blocked: false
                });

                removeReminder();
            }
        });

        container.appendChild(heading);
        container.appendChild(required);
        container.appendChild(input);

        overlay.appendChild(container);

        // Capture phase so the click never reaches the page underneath
        overlay.addEventListener("click", event => {
            event.stopPropagation();
            event.preventDefault();
            input.focus();
        }, true);

        // Escape, F5 and Ctrl+R are swallowed here so the page cannot be refreshed away from the lock
        overlay.addEventListener("keydown", event => {
            if (
                event.key === "Escape" ||
                event.key === "F5" ||
                (event.ctrlKey && event.key.toLowerCase() === "r")
            ) {
                event.preventDefault();
                event.stopPropagation();
            }
        }, true);

        // A shadow root keeps the website's styles out of the lock box
        host = document.createElement("div");
        host.style.setProperty("all", "initial", "important");
        host.attachShadow({ mode: "closed" }).appendChild(overlay);

        // Stop site shortcuts (such as YouTube's) reacting to typing
        for (const type of ["keydown", "keypress", "keyup"]) {
            host.addEventListener(type, event => event.stopPropagation());
        }

        document.documentElement.appendChild(host);

        input.focus();
    }

    function removeReminder() {
        if (overlay) {
            host.remove();
            host = null;
            overlay = null;
        }
    }

    await checkBlocked();

    browser.storage.onChanged.addListener((changes, area) => {
        if (
            area === "local" &&
            (changes.blocked || changes.settings)
        ) {
            checkBlocked();
        }
    });
})();
